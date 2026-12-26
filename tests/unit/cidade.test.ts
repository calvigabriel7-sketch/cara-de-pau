import { describe, expect, it } from 'vitest';
import { pick, randInt, seededRng, type Rng } from '../../src/engine/rng';
import { NOBODY, type Id } from '../../src/engine/types';
import { allowedTargets } from '../../src/engine/voting';
import { card, seats, type CidadeOptions } from '../../src/games/cidade/card';
import {
  act, addVote, after, aloud, answerOf, awakeNow, calls, callAct, callDone, castVote, chooseHost, closeCount, create, follow, isOut, living, nightfall, openTurn, openVote, orderOf,
  playing, problem, rest, roleOf, secretOf, seen, sleeper, tied, voter, wake, winnerSide, type CidadeState,
} from '../../src/games/cidade/engine';
import { cast, castProblem, castText, MAX_INFILTRATORS, recommended, ROLES, total, type Role } from '../../src/games/cidade/roles';
import { recordGame } from '../../src/engine/stats';
import { anyOptions, checkEnd, crowd, must, NOW, resaved, runMany, setup } from './games-kit';

const D = card.defaults;
const make = (n: number, o: Partial<CidadeOptions> = {}, seed = 1) => create(setup<CidadeOptions>('cidade', n, o, seed));

/** Mesa com papéis escolhidos a dedo: p0 recebe o primeiro, e assim por diante. */
function table(roles: Role[], o: Partial<CidadeOptions> = {}): CidadeState {
  const g = make(roles.length, { calmFirst: false, ...o });
  return { ...g, roles: Object.fromEntries(roles.map((r, i) => [`p${i}`, r])), stage: 'anoitece' };
}
const rng = seededRng(3);
/** Uma noite inteira. Quem não está em `plan` escolhe a si mesmo. */
function night(g: CidadeState, plan: Record<Id, Id | null> = {}, r: Rng = rng): CidadeState {
  g = nightfall(g);
  while (g.stage === 'noite') {
    const id = sleeper(g);
    g = rest(act(g, id, id in plan ? plan[id]! : id), r);
  }
  return g;
}
/** O dia inteiro, com a roda decidindo em voz alta. */
const day = (g: CidadeState, out: Id | null) => aloud(openVote(wake(g, NOW)), out);
const T: Role[] = ['infiltrado', 'detetive', 'medico', 'guardiao', 'fofoqueiro', 'bobo', 'cidadao', 'cidadao', 'cidadao'];

describe('Cidade Dorme: elenco', () => {
  it('a recomendação cresce com a roda e nunca começa empatada', () => {
    for (let n = 5; n <= 24; n++) {
      expect(recommended(n)).toBeLessThanOrEqual(MAX_INFILTRATORS(n));
      expect(recommended(n) * 2).toBeLessThan(n);
      if (n > 5) expect(recommended(n)).toBeGreaterThanOrEqual(recommended(n - 1));
      for (const mode of ['simples', 'completo'] as const) {
        const c = cast(n, { ...D, mode });
        expect(total(c), `${mode} ${n}`).toBeLessThan(n);
        expect(castProblem(c, n)).toBeNull();
      }
    }
    expect([5, 6, 7, 11, 15, 19, 24].map(recommended)).toEqual([1, 1, 2, 3, 4, 5, 5]);
  });

  it('os papéis especiais entram conforme a roda cresce', () => {
    const names = (n: number, mode: CidadeOptions['mode']) => castText(cast(n, { ...D, mode }), n);
    expect(names(5, 'simples')).toBe('Na roda: 1 infiltrado, detetive, médico e 2 cidadãos.');
    expect(names(9, 'completo')).toBe('Na roda: 2 infiltrados, detetive, médico, fofoqueiro, guardião, bobo da corte e 2 cidadãos.');
    expect(cast(8, { ...D, mode: 'completo' })).toMatchObject({ fofoqueiro: 1, bobo: 1, guardiao: 0 });
  });

  it('manual: respeita o pedido, e recusa o que não cabe', () => {
    const o = { mode: 'manual', infiltrators: 2, detectives: 2, doctors: 2, gossips: 2, guardian: true, jester: true } as const;
    expect(problem(setup<CidadeOptions>('cidade', 8, o))).toMatch(/10 papéis para 8/);
    expect(() => make(8, o)).toThrow();
    const g = make(10, o);
    expect(Object.values(g.roles).sort()).toEqual(['bobo', 'detetive', 'detetive', 'fofoqueiro', 'fofoqueiro', 'guardiao', 'infiltrado', 'infiltrado', 'medico', 'medico']);
    const bare = make(5, { mode: 'manual', infiltrators: 1, detectives: 0, doctors: 0 });
    expect(Object.values(bare.roles).filter((r) => r === 'cidadao')).toHaveLength(4);
  });

  it('toda combinação possível de papéis distribui exatamente o elenco', () => {
    let seed = 0;
    for (const n of [5, 7, 12, 24]) for (const infiltrators of [0, 1, 3]) for (const detectives of [0, 2]) for (const doctors of [0, 1]) for (const gossips of [0, 2]) for (const guardian of [false, true]) for (const jester of [false, true]) {
      const o = { mode: 'manual', infiltrators, detectives, doctors, gossips, guardian, jester } as const;
      const c = cast(n, { ...D, ...o });
      if (total(c) > n) { expect(problem(setup<CidadeOptions>('cidade', n, o))).toBeTruthy(); continue; }
      const g = make(n, o, seed++);
      const count = (r: Role) => Object.values(g.roles).filter((x) => x === r).length;
      for (const r of Object.keys(c) as (keyof typeof c)[]) expect(count(r)).toBe(c[r]);
      expect(count('cidadao')).toBe(n - total(c));
    }
  });

  it('o papel é sorteado: ninguém fica preso a uma cadeira', () => {
    const hits = new Map<Id, number>();
    for (let seed = 0; seed < 700; seed++) {
      const g = make(7, {}, seed);
      for (const p of g.players) if (roleOf(g, p.id) === 'infiltrado') hits.set(p.id, (hits.get(p.id) ?? 0) + 1);
    }
    for (const n of hits.values()) expect(n).toBeGreaterThan(140);
    expect(hits.size).toBe(7);
  });
});

describe('Cidade Dorme: segredo', () => {
  it('todos recebem folheto no mesmo formato, na entrada e à noite', () => {
    const g = nightfall(table(T));
    for (const p of g.players) {
      for (const s of [secretOf(g, p.id), orderOf(g, p.id), answerOf({ ...g, acts: { [p.id]: 'p6' } }, p.id)]) {
        expect(s.role && s.main && s.note, p.id).toBeTruthy();
        expect(s.kicker).toBe('');
        expect(JSON.stringify(s)).not.toMatch(/undefined|null/);
      }
      expect(secretOf(g, p.id).role).toBe(`Você é ${ROLES[roleOf(g, p.id)].name}`);
    }
  });

  it('a noite tem uma vez para cada vivo, na ordem da roda, com ou sem poder', () => {
    let g = nightfall(table(T));
    const order: Id[] = [];
    while (g.stage === 'noite') {
      order.push(sleeper(g));
      expect(() => rest(g, rng)).toThrow();
      g = act(g, sleeper(g), 'p8');
      expect(() => act(g, sleeper(g), 'p7')).toThrow();
      g = rest(g, rng);
    }
    expect(order).toEqual(T.map((_, i) => `p${i}`));
    expect(() => act(nightfall(table(T)), 'p3', 'p1')).toThrow(/vez/);
  });

  it('o tempo é o mesmo para todos e só corre depois de abrir a tela', () => {
    const g = nightfall(table(T, { nightTime: 20 }));
    expect(g.clock).toMatchObject({ endsAt: null, left: 20_000 });
    expect(openTurn(g, NOW).clock!.endsAt).toBe(NOW + 20_000);
    const next = rest(act(openTurn(g, NOW), 'p0', null), rng);
    expect(next.clock).toMatchObject({ endsAt: null, left: 20_000 });
    expect(answerOf(act(g, 'p0', null), 'p0').main).toBe('Você dormiu no ponto');
  });

  it('infiltrados só sabem dos parceiros quando a regra permite', () => {
    const roles: Role[] = ['infiltrado', 'infiltrado', 'detetive', 'cidadao', 'cidadao', 'cidadao'];
    expect(secretOf(table(roles, { know: true }), 'p0').note).toContain('Pessoa 1');
    const blind = table(roles, { know: false });
    expect(secretOf(blind, 'p0').note).not.toContain('Pessoa');
    expect(secretOf(blind, 'p0').note).toContain('não se conhecem');
    expect(orderOf(act(nightfall(blind), 'p0', 'p3'), 'p1').note).not.toContain('Pessoa');
    expect(orderOf(act(nightfall(table(roles, { know: true })), 'p0', 'p3'), 'p1').note).toContain('Pessoa 0 escolheu Pessoa 3');
    // Quem não é infiltrado nunca lê nome de infiltrado.
    for (const id of ['p2', 'p3', 'p4']) expect(secretOf(blind, id).note).not.toContain('Pessoa');
  });
});

describe('Cidade Dorme: ações da noite', () => {
  it('sem proteção, o alvo não acorda', () => {
    const g = night(table(T), { p0: 'p6' });
    expect(g).toMatchObject({ stage: 'amanhece', out: [{ id: 'p6', how: 'noite' }] });
    expect(g.nights[0]).toMatchObject({ target: 'p6', victim: 'p6', saved: false, shield: null });
  });

  it('o médico salva quem protegeu, inclusive a si mesmo', () => {
    expect(night(table(T), { p0: 'p6', p2: 'p6' })).toMatchObject({ out: [], nights: [{ target: 'p6', victim: null, saved: true }] });
    expect(night(table(T), { p0: 'p2', p2: 'p2' }).out).toEqual([]);
    expect(night(table(T, { selfHeal: false }), { p0: 'p2', p2: 'p2' }).out).toEqual([{ id: 'p2', how: 'noite' }]);
  });

  it('repetir o paciente na noite seguinte não adianta; alternar, sim', () => {
    let g = night(table(T), { p0: 'p6', p2: 'p6' });
    g = follow(day(g, null), rng);
    expect(orderOf(nightfall(g), 'p2').note).toContain('Ontem foi Pessoa 6');
    const again = night(g, { p0: 'p6', p2: 'p6' });
    expect(again.out).toEqual([{ id: 'p6', how: 'noite' }]);
    let other = night(g, { p0: 'p7', p2: 'p7' });
    expect(other.out).toEqual([]);
    other = night(follow(day(other, null), rng), { p0: 'p6', p2: 'p6' });
    expect(other.out).toEqual([]);
  });

  it('o guardião cai no lugar de quem guarda; guardar a si mesmo não vale', () => {
    expect(night(table(T), { p0: 'p6', p3: 'p6' })).toMatchObject({ out: [{ id: 'p3', how: 'noite' }], nights: [{ target: 'p6', victim: 'p3', shield: 'p3', saved: true }] });
    expect(night(table(T), { p0: 'p3', p3: 'p3' }).out).toEqual([{ id: 'p3', how: 'noite' }]);
    expect(night(table(T), { p0: 'p3', p3: 'p6' }).out).toEqual([{ id: 'p3', how: 'noite' }]);
  });

  it('médico no alvo vale antes do guardião, e médico no guardião salva os dois', () => {
    expect(night(table(T), { p0: 'p6', p2: 'p6', p3: 'p6' })).toMatchObject({ out: [], nights: [{ victim: null, shield: null, saved: true }] });
    expect(night(table(T), { p0: 'p6', p2: 'p3', p3: 'p6' })).toMatchObject({ out: [], nights: [{ victim: null, shield: 'p3', saved: true }] });
  });

  it('detetive e fofoqueiro recebem a verdade, mesmo se caírem nessa noite', () => {
    const g = nightfall(table(T));
    const ask = (by: Id, t: Id) => answerOf({ ...g, acts: { [by]: t } }, by).main;
    expect(ask('p1', 'p0')).toBe('Pessoa 0 é infiltrado');
    for (const id of ['p2', 'p5', 'p6']) expect(ask('p1', id)).toMatch(/não é infiltrado/);
    for (const id of ['p0', 'p1', 'p2', 'p3']) expect(ask('p4', id)).toMatch(/tem poder/);
    for (const id of ['p5', 'p6']) expect(ask('p4', id)).toMatch(/dorme a noite toda/);
    expect(night(table(T), { p0: 'p1', p1: 'p0' }).nights[0]!.acts.p1).toBe('p0');
  });

  it('noite calma: ninguém cai, mas o detetive trabalha', () => {
    const g = night(table(T, { calmFirst: true }), { p0: 'p6', p1: 'p0' });
    expect(g).toMatchObject({ out: [], nights: [{ target: null, victim: null }] });
    const second = night(follow(day(g, null), rng), { p0: 'p6' });
    expect(second.out).toEqual([{ id: 'p6', how: 'noite' }]);
  });

  it('vários infiltrados: vale o mais escolhido, e mirar em parceiro não ataca', () => {
    const roles: Role[] = ['infiltrado', 'infiltrado', 'infiltrado', 'cidadao', 'cidadao', 'cidadao', 'cidadao', 'cidadao'];
    expect(night(table(roles), { p0: 'p4', p1: 'p5', p2: 'p5' }).out).toEqual([{ id: 'p5', how: 'noite' }]);
    expect(night(table(roles, { know: false }), { p0: 'p1', p1: 'p1', p2: 'p6' }).out).toEqual([{ id: 'p6', how: 'noite' }]);
    expect(night(table(roles), { p0: 'p1', p1: 'p1', p2: null }).out).toEqual([]);
    const seen = new Set<Id>();
    for (let i = 0; i < 60; i++) seen.add(night(table(roles), { p0: 'p4', p1: 'p5', p2: null }, seededRng(i)).out[0]!.id);
    expect([...seen].sort()).toEqual(['p4', 'p5']);
  });

  it('quem saiu não age, não é escolhido e não vota', () => {
    let g = night(table(T), { p0: 'p2', p2: 'p1' });
    g = nightfall(follow(day(g, 'p8'), rng));
    expect(living(g).map((p) => p.id)).toEqual(['p0', 'p1', 'p3', 'p4', 'p5', 'p6', 'p7']);
    expect(() => act(g, 'p0', 'p2')).toThrow(/saiu/);
    g = openVote(wake(night({ ...g, stage: 'anoitece' }, { p0: 'p7' }), NOW));
    expect(g.vote!.voters).toEqual(['p0', 'p1', 'p3', 'p4', 'p5', 'p6']);
    expect(g.vote!.candidates).toEqual(g.vote!.voters);
  });
});

describe('Cidade Dorme: votação', () => {
  const open = (o: Partial<CidadeOptions> = {}) => openVote(wake(night(table(T, { calmFirst: true, ...o })), NOW));
  const count = (g: CidadeState, votes: Record<string, number>) => { for (const [t, n] of Object.entries(votes)) for (let i = 0; i < n; i++) g = addVote(g, t, 1); return closeCount(g); };

  it('em voz alta: soma, limita ao número de eleitores e tira o mais votado', () => {
    let g = open();
    for (let i = 0; i < 20; i++) g = addVote(g, 'p6', 1);
    expect(g.vote!.counts.p6).toBe(8);
    g = count(open(), { p6: 4, p7: 3, [NOBODY]: 2 });
    expect(g).toMatchObject({ stage: 'veredito', out: [{ id: 'p6', how: 'voto' }] });
    expect(after(g)).toBe('noite');
  });

  it('"Ninguém" com tantos votos quanto o mais votado poupa a pessoa', () => {
    expect(count(open(), { p6: 4, [NOBODY]: 4 }).out).toEqual([]);
    expect(count(open(), {}).out).toEqual([]);
    expect(open({ abstain: false }).vote!.declarations).toEqual([]);
  });

  it('secreta: cada um vota uma vez, na vez dele, e nunca em si', () => {
    let g = open({ voting: 'digital' });
    expect(() => castVote(g, 'p3', 'p6')).toThrow();
    expect(() => castVote(g, 'p0', 'p0')).toThrow();
    while (g.stage === 'votacao') g = castVote(g, voter(g)!, voter(g) === 'p6' ? 'p7' : 'p6');
    expect(g.out).toEqual([{ id: 'p6', how: 'voto' }]);
    expect(g.days[0]!.counts).toMatchObject({ p6: 8, p7: 1 });
  });

  it('empate: vota de novo só entre os empatados, e o segundo empate não tira ninguém', () => {
    const g = count(open({ tie: 'revota' }), { p6: 3, p7: 3, p8: 1 });
    expect(tied(g)).toEqual(['p6', 'p7']);
    expect(after(g)).toBe('revota');
    const again = follow(g, rng);
    expect(again.vote).toMatchObject({ candidates: ['p6', 'p7'], declarations: [], revote: 1 });
    expect(count(again, { p6: 4, p7: 2 }).out).toEqual([{ id: 'p6', how: 'voto' }]);
    const twice = count(again, { p6: 4, p7: 4 });
    expect(twice.out).toEqual([]);
    expect(after(twice)).toBe('noite');
    expect(twice.days).toHaveLength(1);
  });

  it('empate: ninguém sai, ou a sorte decide entre os empatados', () => {
    expect(after(count(open({ tie: 'ninguem' }), { p6: 3, p7: 3 }))).toBe('noite');
    const seen = new Set<Id>();
    for (let i = 0; i < 40; i++) seen.add(follow(count(open({ tie: 'sorteio' }), { p6: 3, p7: 3 }), seededRng(i)).out.at(-1)!.id);
    expect([...seen].sort()).toEqual(['p6', 'p7']);
  });
});

describe('Cidade Dorme: quem vence', () => {
  it('a cidade vence quando o último infiltrado sai, junto com quem caiu no caminho', () => {
    let g = night(table(T), { p0: 'p6' });
    g = day(g, 'p0');
    expect(after(g)).toBe('fim');
    g = follow(g, rng);
    expect(g.outcome).toMatchObject({ title: 'A cidade acordou', tone: 'vitoria' });
    expect(g.outcome!.winners.sort()).toEqual(['p1', 'p2', 'p3', 'p4', 'p6', 'p7', 'p8']);
  });

  it('os infiltrados vencem ao empatar em número, de noite ou de dia', () => {
    const roles: Role[] = ['infiltrado', 'infiltrado', 'cidadao', 'cidadao', 'cidadao'];
    let g = night(table(roles), { p0: 'p2', p1: 'p2' });
    expect(winnerSide(g)).toBe('infiltrados');
    g = wake(g, NOW);
    expect(g.outcome).toMatchObject({ winners: ['p0', 'p1'], tone: 'queda' });
    const byDay = follow(day(night(table(roles, { calmFirst: true })), 'p3'), rng);
    expect(byDay.outcome!.title).toBe('A cidade caiu');
  });

  it('votar no bobo dá a vitória a ele, e o jogo segue', () => {
    let g = follow(day(night(table(T, { calmFirst: true })), 'p5'), rng);
    expect(g).toMatchObject({ stage: 'anoitece', night: 2, outcome: null });
    g = follow(day(night(g, { p0: 'p6' }), 'p0'), rng);
    expect(g.outcome!.winners).toContain('p5');
    expect(g.outcome!.ranking[1]).toEqual(['p0']);
    expect(g.outcome!.highlights.join()).toMatch(/bobo/);
  });

  it('na regra curta, votar no bobo acaba com o jogo; morrer de noite não conta', () => {
    const g = follow(day(night(table(T, { calmFirst: true, jesterWin: 'acaba' })), 'p5'), rng);
    expect(g.outcome).toMatchObject({ winners: ['p5'], title: 'O bobo riu por último' });
    const slept = night(table(T, { jesterWin: 'acaba' }), { p0: 'p5' });
    expect(winnerSide(slept)).toBeNull();
    expect(follow(day(slept, 'p0'), rng).outcome!.winners).not.toContain('p5');
  });
});

describe('Cidade Dorme: com narrador', () => {
  it('quem conduz fica fora do jogo, e são pelo menos 6', () => {
    expect(problem(setup<CidadeOptions>('cidade', 5, { narrator: 'pessoa' }))).toMatch(/6/);
    const g = make(8, { narrator: 'pessoa' });
    expect(g).toMatchObject({ stage: 'narrador', roles: {} });
    const on = chooseHost(g, 'p3', rng);
    expect(playing(on).map((p) => p.id)).not.toContain('p3');
    expect(Object.keys(on.roles)).toHaveLength(7);
    expect(seats(on.options, 8)).toBe(7);
    expect(chooseHost(g, null, rng).host).toBeTruthy();
    expect(() => chooseHost(g, 'zzz', rng)).toThrow();
  });

  it('chama todo papel que começou o jogo, até os que já saíram', () => {
    const g = nightfall({ ...table([...T, 'cidadao'], { narrator: 'pessoa' }), host: 'p9', roles: Object.fromEntries(T.map((r, i) => [`p${i}`, r])) });
    expect(calls(g).map((c) => c.role)).toEqual(['infiltrado', 'detetive', 'fofoqueiro', 'medico', 'guardiao']);
    const gone = { ...g, out: [{ id: 'p1', how: 'voto' as const }] };
    expect(calls(gone)).toHaveLength(5);
    expect(awakeNow(gone, calls(gone)[1]!)).toEqual([]);
    let x = g;
    for (const t of ['p6', 'p0', 'p2', 'p6', 'p7']) x = callDone(callAct(x, t), rng);
    expect(x).toMatchObject({ stage: 'amanhece', out: [], nights: [{ target: 'p6', saved: true }] });
  });
});

/** Uma partida com decisões sorteadas, conferida a cada etapa. */
function play(n: number, seed: number, r: Rng): CidadeState | null {
  const s = setup<CidadeOptions>('cidade', n, anyOptions('cidade', n, r), seed);
  if (problem(s)) return null;
  let g = create(s);
  for (let i = 0; g.stage !== 'resultado'; i++) {
    must(i < 9000, `sem fim em ${g.stage}, noite ${g.night}`);
    const before = g;
    const alive = living(g).map((p) => p.id);
    switch (g.stage) {
      case 'narrador': g = chooseHost(g, r() < 0.5 ? null : pick(r, g.players).id, r); break;
      case 'papeis': g = seen(g); break;
      case 'anoitece': g = nightfall(g); break;
      case 'noite':
        if (g.host) g = g.told ? callDone(g, r) : callAct(g, r() < 0.1 ? null : pick(r, alive));
        else g = g.told ? rest(g, r) : act(openTurn(g, NOW), sleeper(g), r() < 0.1 ? null : pick(r, alive));
        break;
      case 'amanhece': {
        const d = g.nights.at(-1)!;
        must(!d.victim || roleOf(g, d.victim) !== 'infiltrado', 'infiltrado caiu de noite');
        must(!d.victim || d.victim === d.target || d.victim === d.shield, 'vítima errada');
        g = wake(g, NOW);
        break;
      }
      case 'dia': g = openVote(g); break;
      case 'votacao':
        if (g.options.voting === 'verbal') g = aloud(g, r() < 0.15 ? null : pick(r, g.vote!.candidates));
        else if (g.options.voting === 'digital') g = castVote(g, voter(g)!, pick(r, allowedTargets(g.vote!, voter(g)!, false)));
        else { for (let k = randInt(r, 0, alive.length); k > 0; k--) g = addVote(g, pick(r, [...g.vote!.candidates, ...g.vote!.declarations]), 1); g = closeCount(g); }
        break;
      case 'veredito': g = follow(g, r); break;
    }
    if (g.stage !== before.stage) g = resaved(g);
    must(new Set(g.out.map((o) => o.id)).size === g.out.length, 'saiu duas vezes');
    must(!g.host || !isOut(g, g.host), 'narrador saiu');
    if (g.stage === 'anoitece' || g.stage === 'dia') must(winnerSide(g) === null, 'passou do fim');
  }
  return g;
}

it('2.000 partidas com regras sorteadas terminam com o lado certo vencendo', { timeout: 60_000 }, () => {
  let done = 0;
  runMany('cidade', 2000, (n, seed, r) => {
    const g = play(n, seed, r);
    if (!g) return;
    done++;
    checkEnd(g);
    const bad = playing(g).filter((p) => roleOf(g, p.id) === 'infiltrado').map((p) => p.id);
    const standing = bad.filter((id) => !isOut(g, id));
    const o = g.outcome!;
    const jester = g.out.find((x) => x.how === 'voto' && roleOf(g, x.id) === 'bobo')?.id;
    if (o.title === 'A cidade acordou') must(standing.length === 0 && bad.every((id) => !o.winners.includes(id)), 'cidade venceu com infiltrado solto');
    else if (o.title === 'A cidade caiu') must(standing.length * 2 >= living(g).length && bad.every((id) => o.winners.includes(id)), 'infiltrados venceram sem empatar');
    else must(o.winners.length === 1 && o.winners[0] === jester, 'fim sem dono');
    must(!jester || o.winners.includes(jester), 'bobo votado não venceu');
    const book = recordGame({}, g, {});
    must(Object.keys(book).length === playing(g).length, 'narrador entrou na estatística');
  });
  // Só ficam de fora as escolhas manuais que não cabem na roda.
  expect(done).toBeGreaterThan(1700);
});

it('equilíbrio: nem a cidade nem os infiltrados ganham quase sempre', () => {
  const wins = { cidade: 0, infiltrados: 0 };
  for (let seed = 0; seed < 600; seed++) {
    const r = seededRng(seed);
    const n = 6 + (seed % 12);
    let g = create({ ...setup<CidadeOptions>('cidade', n, { voting: 'verbal' }, seed), players: crowd(n) });
    while (g.stage === 'papeis') g = seen(g);
    const known = new Set<Id>();
    while (g.stage !== 'resultado') {
      const alive = living(g).map((p) => p.id);
      const good = alive.filter((id) => roleOf(g, id) !== 'infiltrado');
      if (g.stage === 'anoitece') {
        const plan: Record<Id, Id> = {};
        const target = pick(r, good);
        for (const id of alive) {
          plan[id] = roleOf(g, id) === 'infiltrado' ? target : pick(r, alive);
          if (roleOf(g, id) === 'detetive' && roleOf(g, plan[id]!) === 'infiltrado') known.add(plan[id]!);
        }
        g = night(g, plan, r);
        // O detetive só conta o que sabe se acordar.
        if (!living(g).some((p) => roleOf(g, p.id) === 'detetive')) known.clear();
      } else if (g.stage === 'amanhece') g = wake(g, NOW);
      else if (g.stage === 'dia') {
        const caught = [...known].find((id) => !isOut(g, id));
        g = aloud(openVote(g), caught && r() < 0.7 ? caught : pick(r, alive));
      } else g = follow(g, r);
    }
    wins[g.outcome!.title === 'A cidade caiu' ? 'infiltrados' : 'cidade']++;
  }
  expect(wins.cidade).toBeGreaterThan(150);
  expect(wins.infiltrados).toBeGreaterThan(150);
});
