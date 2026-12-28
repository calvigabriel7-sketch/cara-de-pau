import { describe, expect, it } from 'vitest';
import { pick, randInt } from '../../src/engine/rng';
import type { Id } from '../../src/engine/types';
import type { AmigosOptions } from '../../src/games/amigos/card';
import * as amigos from '../../src/games/amigos/engine';
import type { ProibidaOptions } from '../../src/games/proibida/card';
import * as proibida from '../../src/games/proibida/engine';
import type { QuemSouOptions } from '../../src/games/quemsou/card';
import * as quemsou from '../../src/games/quemsou/engine';
import type { TelefoneOptions } from '../../src/games/telefone/card';
import * as telefone from '../../src/games/telefone/engine';
import { anyOptions, checkEnd, custom, must, NOW, resaved, runMany, setup } from './games-kit';

describe('Palavra Proibida', () => {
  const start = (n: number, o: Partial<ProibidaOptions> = {}, seed = 1) => {
    let g = proibida.create(setup<ProibidaOptions>('proibida', n, o, seed));
    while (g.stage === 'segredo') g = proibida.seen(g, NOW);
    return g;
  };
  const word = (g: proibida.ProibidaState, id: Id) => g.banned[id]![0]!.text;

  it('caçada: uma roda só, cada um caça outro e ninguém conhece a própria palavra', () => {
    for (let seed = 0; seed < 50; seed++) {
      const g = start(6, {}, seed);
      let id: Id = 'p0';
      const seen = new Set<Id>();
      while (!seen.has(id)) { seen.add(id); id = proibida.preyOf(g, id); }
      expect(seen.size).toBe(6);
      for (const p of g.players) {
        const s = proibida.secretOf(g, p.id);
        const prey = proibida.preyOf(g, p.id);
        expect(prey).not.toBe(p.id);
        expect(s.main).toBe(word(g, prey));
        expect(s.main).not.toBe(word(g, p.id));
        expect(s.kicker).toBe(`Faça ${g.players.find((x) => x.id === prey)!.name} dizer`);
        expect(s.note).toBe(proibida.secretOf(g, 'p0').note);
        expect(proibida.hunterOf(g, prey)).toBe(p.id);
      }
    }
  });

  it('pegou: a presa perde vida, a palavra muda e o caçador relê; sem vida, ele herda a presa', () => {
    let g = start(4, { lives: 1 });
    const prey = proibida.preyOf(g, 'p0');
    const next = proibida.preyOf(g, prey);
    const said = word(g, prey);
    expect(() => proibida.caught(g, 'p0', next, word(g, next), true)).toThrow(/presa/);
    expect(() => proibida.caught(g, 'p0', prey, 'outra', true)).toThrow();
    g = proibida.caught(g, 'p0', prey, said, true);
    expect(g.lives[prey]).toBe(0);
    expect(proibida.preyOf(g, 'p0')).toBe(next);
    expect(g.stale).toEqual(['p0']);
    expect(proibida.checked(g, 'p0').stale).toEqual([]);
    expect(() => proibida.caught(g, prey, next, word(g, next), true)).toThrow(/saiu/);
  });

  it('alarme falso não tira vida, mas troca a palavra que apareceu', () => {
    const g = start(4, { lives: 2 });
    const prey = proibida.preyOf(g, 'p0');
    const x = proibida.caught(g, 'p0', prey, word(g, prey), false);
    expect(x.lives).toEqual(g.lives);
    expect(word(x, prey)).not.toBe(word(g, prey));
    expect(proibida.catches(x, 'p0')).toBe(0);
  });

  it('só a sua: qualquer um pode pegar qualquer um, e quem relê é quem falou', () => {
    const g = start(4, { style: 'propria', lives: 2 });
    expect(proibida.secretOf(g, 'p1').main).toBe(word(g, 'p1'));
    const x = proibida.caught(g, 'p0', 'p1', word(g, 'p1'), true);
    expect(x.stale).toEqual(['p1']);
    expect(() => proibida.caught(g, 'p1', 'p1', word(g, 'p1'), true)).toThrow();
  });

  it('sobrou um, acabou; no fim do tempo, vence quem tem mais pontos', () => {
    let g = start(3, { lives: 1 });
    while (!g.outcome) g = proibida.caught(g, 'p0', proibida.preyOf(g, 'p0'), word(g, proibida.preyOf(g, 'p0')), true);
    expect(g.outcome).toMatchObject({ winners: ['p0'], title: 'Boca fechada', points: { p0: 5 } });
    const t = start(4, { lives: 2 });
    const prey = proibida.preyOf(t, 'p0');
    const end = proibida.finish(proibida.caught(t, 'p0', prey, word(t, prey), true));
    expect(end.outcome!.winners).toEqual(['p0']);
    expect(proibida.finish(start(4)).outcome).toMatchObject({ winners: [], title: 'Ninguém escorregou' });
  });

  it('sem tempo, alguém precisa sair mesmo com a eliminação desligada', () => {
    expect(proibida.eliminates({ ...start(3).options, elimination: false, time: 0 })).toBe(true);
    const g = start(4, { elimination: false, time: 300 });
    const prey = proibida.preyOf(g, 'p0');
    const x = proibida.caught(g, 'p0', prey, word(g, prey), true);
    expect(proibida.alive(x)).toHaveLength(4);
  });
});

describe('Quem Sou Eu?', () => {
  const make = (n: number, o: Partial<QuemSouOptions> = {}, seed = 1) => quemsou.create(setup<QuemSouOptions>('quemsou', n, o, seed));

  it('contra o relógio: soma acertos, limita os pulos e emenda uma vez na outra', () => {
    let g = quemsou.go(make(2, { skips: 1, time: 60 }), NOW);
    const seen = [quemsou.shown(g).text];
    g = quemsou.hit(g);
    seen.push(quemsou.shown(g).text);
    g = quemsou.skip(g);
    expect(quemsou.canSkip(g)).toBe(false);
    expect(quemsou.skip(g)).toBe(g);
    seen.push(quemsou.shown(g).text);
    expect(new Set(seen).size).toBe(3);
    g = quemsou.timeUp(g, NOW);
    expect(quemsou.thisTurn(g).map((l) => l.text)).toEqual(seen);
    expect(quemsou.nextUp(g)).toBe(g.order[1]);
    expect(() => quemsou.close(g)).toThrow(/falta/);
    // Da tela de fim de vez direto para a próxima pessoa, com o relógio cheio.
    g = quemsou.go(g, NOW + 5);
    expect(g).toMatchObject({ stage: 'jogo', turn: 1, seen: 0, clock: { endsAt: NOW + 5 + 60_000 } });
    expect(quemsou.canSkip(g)).toBe(true);
    g = quemsou.timeUp(g, NOW);
    expect(quemsou.nextUp(g)).toBeNull();
    expect(() => quemsou.go(g, NOW)).toThrow();
    expect(quemsou.close(g).outcome!.winners).toEqual([g.order[0]]);
    expect(quemsou.canSkip(quemsou.go(make(3, { skips: -1 }), NOW))).toBe(false);
  });

  it('fim da vez: dá para corrigir o que foi marcado e aceitar a do apito, só na própria vez', () => {
    let g = quemsou.timeUp(quemsou.skip(quemsou.hit(quemsou.go(make(2), NOW))), NOW);
    const who = quemsou.current(g);
    expect([quemsou.hits(g), g.points[who]]).toEqual([1, 1]);
    g = quemsou.fix(quemsou.fix(g, 1), 2);
    expect([quemsou.hits(g), g.points[who]]).toEqual([3, 3]);
    g = quemsou.fix(g, 0);
    expect([quemsou.hits(g), g.points[who]]).toEqual([2, 2]);
    expect(() => quemsou.fix(g, 3)).toThrow();
    expect(() => quemsou.fix(g, -1)).toThrow();
    g = quemsou.go(g, NOW);
    expect(() => quemsou.fix(g, 0)).toThrow(/etapa/);
    g = quemsou.fix(quemsou.timeUp(g, NOW), 0);
    expect(g.log.map((l) => l.ok)).toEqual([false, true, true, true]);
    expect(g.points).toEqual({ [who]: 2, [quemsou.current(g)]: 1 });
  });

  it('uma por pessoa: cada um joga uma vez só, e quem descobre antes ganha mais', () => {
    let g = make(4, { style: 'perguntas', cap: 180 });
    const spent: [number, boolean][] = [[50_000, true], [20_000, true], [400_000, true], [30_000, false]];
    const order: Id[] = [];
    for (const [ms, ok] of spent) {
      g = quemsou.go(g, NOW);
      order.push(quemsou.current(g));
      g = quemsou.settle(g, ok, NOW + ms);
    }
    expect(order).toEqual(g.order);
    // O celular pode ter ficado bloqueado: o tempo nunca passa do limite.
    expect(order.map((id) => g.quests[id]!.ms)).toEqual([50_000, 20_000, 180_000, 30_000]);
    g = quemsou.close(g);
    expect(order.map((id) => g.points[id])).toEqual([2, 3, 1, 0]);
    expect(g.outcome).toMatchObject({ winners: [order[1]], truth: '3 de 4 se descobriram' });
    expect(g.outcome!.reason).toMatch(/descobriu em 20 segundos\.$/);
    expect(quemsou.howLong(72_400)).toBe('1 min 12 s');
    expect(quemsou.howLong(120_000)).toBe('2 min');
    expect(quemsou.howLong(1000)).toBe('1 segundo');
  });

  it('uma por pessoa: passar a vez guarda o nome para a próxima volta', () => {
    let g = make(3, { style: 'perguntas' });
    const names = Object.fromEntries(g.order.map((id) => [id, g.quests[id]!.who.text]));
    const turns: string[] = [];
    for (let i = 0; i < 6; i++) {
      g = quemsou.go(g, NOW + i * 60_000);
      const id = quemsou.current(g);
      turns.push(id);
      expect(quemsou.shown(g).text).toBe(names[id]);
      g = quemsou.pass(g, NOW + i * 60_000 + 10_000);
      expect(quemsou.passed(g)).toBe(true);
      expect(g.quests[id]).toMatchObject({ done: null, ms: i < 3 ? 10_000 : 20_000 });
      expect(() => quemsou.fix(g)).toThrow(/jogando/);
      expect(() => quemsou.close(g)).toThrow(/falta/);
    }
    expect(turns).toEqual([...g.order, ...g.order]);
    // O tempo soma as voltas: 20 s de antes mais 5 s de agora.
    g = quemsou.settle(quemsou.go(g, NOW), true, NOW + 5000);
    expect(g.quests[g.order[0]!]).toMatchObject({ done: 'acertou', ms: 25_000 });
    expect(quemsou.passed(g)).toBe(false);
    // Quem já descobriu sai da volta, e quem sobra sozinho não tem para quem passar.
    g = quemsou.go(g, NOW);
    expect(quemsou.current(g)).toBe(g.order[1]);
    g = quemsou.go(quemsou.settle(g, false, NOW), NOW);
    expect(quemsou.current(g)).toBe(g.order[2]);
    expect(quemsou.canPass(g)).toBe(false);
    expect(quemsou.pass(g, NOW)).toBe(g);
    g = quemsou.close(quemsou.settle(g, true, NOW + 1000));
    expect(g.outcome!.winners).toEqual([g.order[2]]);
  });

  it('uma por pessoa: com limite, o tempo continua de onde parou', () => {
    let g = quemsou.go(make(2, { style: 'perguntas', cap: 60 }), NOW);
    g = quemsou.pass(g, NOW + 45_000);
    g = quemsou.pass(quemsou.go(g, NOW + 50_000), NOW + 60_000);
    g = quemsou.go(g, NOW + 100_000);
    expect(g.clock).toMatchObject({ total: 60_000, endsAt: NOW + 115_000 });
    g = quemsou.timeUp(g, NOW + 115_000);
    expect(g.quests[g.order[0]!]).toMatchObject({ done: 'desistiu', ms: 60_000 });
    expect(quemsou.go(g, NOW + 200_000).clock).toMatchObject({ endsAt: NOW + 250_000 });
  });

  it('uma por pessoa: tempo esgotado conta como não descobriu, e a roda pode corrigir', () => {
    let g = quemsou.timeUp(quemsou.go(make(2, { style: 'perguntas', cap: 60 }), NOW), NOW + 60_000);
    const who = quemsou.current(g);
    expect(g.quests[who]).toMatchObject({ done: 'desistiu', ms: 60_000 });
    g = quemsou.fix(g);
    expect(g.quests[who]!.done).toBe('acertou');
    g = quemsou.close(quemsou.settle(quemsou.go(quemsou.fix(g), NOW), false, NOW + 9000));
    expect(g.outcome).toMatchObject({ winners: [], title: 'Crise de identidade' });
    expect(quemsou.go(make(2, { style: 'perguntas', cap: 0 }), NOW).clock).toBeNull();
  });

  it('com gente da roda, ninguém recebe a si mesmo', () => {
    for (let seed = 0; seed < 80; seed++) {
      const g = make(5, { style: 'perguntas', packs: ['roda'] }, seed);
      for (const p of g.players) expect(g.quests[p.id]!.who.text).not.toBe(p.name);
      let t = quemsou.go(make(4, { packs: ['roda'] }, seed), NOW);
      for (let i = 0; i < 12; i++) {
        expect(quemsou.shown(t).text).not.toBe(t.players.find((p) => p.id === quemsou.current(t))!.name);
        t = quemsou.hit(t);
      }
    }
  });
});

describe('Telefone Sem Fio', () => {
  const make = (n: number, o: Partial<TelefoneOptions> = {}) => telefone.create(setup<TelefoneOptions>('telefone', n, o));

  it('conta só as palavras que sobreviveram, sem ligar para acento e pontuação', () => {
    expect(telefone.survivors('O sapo comeu o bolo', 'o sapo, comeu bolo')).toEqual([true, true, true, false, true]);
    expect(telefone.survivors('Avó é má', 'avo e ma')).toEqual([true, true, true]);
    expect(telefone.survivors('a b', '')).toEqual([false, false]);
  });

  it('falado: a primeira pessoa lê, a última escreve', () => {
    let g = make(4);
    expect(g.stage).toBe('frase');
    expect(telefone.holder(g)).toBe(g.order[0]);
    const said = telefone.phrase(g);
    expect(telefone.phrase(telefone.swap(g))).not.toBe(said);
    g = telefone.whisper(g);
    expect(telefone.holder(g)).toBe(g.order[3]);
    expect(() => telefone.pass(g, '  ')).toThrow();
    g = telefone.pass(g, said);
    expect(telefone.rate(g.chains[0]!)).toBe(100);
    expect(telefone.next(g).outcome).toMatchObject({ title: 'Linha perfeita', truth: said, winners: [] });
  });

  it('desenho: alterna desenhar e escrever, e cada um só recebe o elo anterior', () => {
    let g = make(4, { style: 'desenho', time: 30 });
    const phrase = telefone.phrase(g);
    expect(telefone.received(g)).toMatchObject({ kind: 'texto', text: phrase });
    expect(telefone.drawing(g)).toBe(true);
    g = telefone.pass(telefone.addStroke(telefone.addStroke(g, [1, 2, 3, 4]), [5, 6, 7, 8]));
    expect(telefone.received(g)).toMatchObject({ kind: 'desenho', by: g.order[0] });
    expect(telefone.drawing(g)).toBe(false);
    expect(g).toMatchObject({ clock: null, strokes: [] });
    g = telefone.pass(g, 'um bicho na praia');
    expect(telefone.received(g)).toMatchObject({ kind: 'texto', text: 'um bicho na praia' });
    expect(JSON.stringify(telefone.received(g))).not.toContain(phrase);
    g = telefone.pass(telefone.undo(telefone.addStroke(g, [1, 1, 2, 2])));
    g = telefone.pass(g, 'fim');
    expect(g.stage).toBe('mostra');
    expect(g.chains[0]!.links.map((l) => l.kind)).toEqual(['desenho', 'texto', 'desenho', 'texto']);
    expect(telefone.lastText(g.chains[0]!)).toBe('fim');
  });

  it('cada rodada tem frase nova e começa em outra pessoa', () => {
    let g = make(3, { rounds: 3 });
    const seen: string[] = [];
    const first: Id[] = [];
    while (g.stage !== 'resultado') {
      seen.push(telefone.phrase(g));
      first.push(g.order[0]!);
      g = telefone.next(telefone.pass(telefone.whisper(g), 'nada disso'));
    }
    expect(new Set(seen).size).toBe(3);
    expect(new Set(first).size).toBe(3);
    expect(g.chains.map((c) => c.phrase)).toEqual(seen);
  });
});

describe('Conhece Teus Amigos?', () => {
  const only = (kind: AmigosOptions['kinds'][number], o: Partial<AmigosOptions> = {}, n = 3) => amigos.create(setup<AmigosOptions>('amigos', n, { kinds: [kind], ...o }));

  it('número: pontua quem chegou mais perto, e cravar vale em dobro', () => {
    let g = only('numero', {}, 4);
    const me = amigos.star(g);
    const [a, b, c] = g.players.filter((p) => p.id !== me).map((p) => p.id) as [Id, Id, Id];
    expect(amigos.questionText(g)).toContain(g.players.find((p) => p.id === me)!.name);
    expect(() => amigos.answerTruth(g, 'muitos')).toThrow();
    g = amigos.answerTruth(g, '1.200');
    expect(() => amigos.guess(g, b, '5')).toThrow();
    g = amigos.guess(amigos.guess(amigos.guess(g, a, '1000'), b, '1300'), c, '900');
    expect(amigos.autoHits(g)).toEqual([b]);
    expect(amigos.score(g, [b]).points[b]).toBe(1);
    const exact = { ...g, guesses: { ...g.guesses, [a]: '1200' } };
    expect(amigos.autoHits(exact)).toEqual([a]);
    expect(amigos.score(exact, [a]).points[a]).toBe(2);
  });

  it('múltipla escolha só aceita as opções, e a resposta certa é conferida pelo app', () => {
    let g = only('multipla');
    const [x, y] = amigos.question(g).choices as [string, string];
    expect(() => amigos.answerTruth(g, 'outra coisa')).toThrow();
    g = amigos.answerTruth(g, x);
    const others = g.players.filter((p) => p.id !== amigos.star(g)).map((p) => p.id);
    g = amigos.guess(amigos.guess(g, others[0]!, x), others[1]!, y);
    expect(amigos.autoHits(g)).toEqual([others[0]]);
    expect(() => amigos.score(g, [amigos.star(g)])).toThrow();
  });

  it('trocar de pergunta mantém a pessoa; todos passam pela berlinda', () => {
    let g = only('aberta', { laps: 2, answers: 'voz' });
    expect(amigos.star(amigos.swap(g))).toBe(amigos.star(g));
    expect(amigos.questionText(amigos.swap(g))).not.toBe(amigos.questionText(g));
    const stars: Id[] = [];
    while (g.stage !== 'resultado') {
      stars.push(amigos.star(g));
      g = amigos.score(amigos.reveal(amigos.answerTruth(g, 'pizza')), []);
    }
    expect(stars).toHaveLength(6);
    expect(new Set(stars.slice(0, 3)).size).toBe(3);
    expect(g.outcome).toMatchObject({ winners: [], tone: 'queda' });
  });

  it('pergunta da turma com barras vira múltipla escolha', () => {
    const s = setup<AmigosOptions>('amigos', 3, { packs: ['proprios'], kinds: ['multipla'] }, 1, { custom: custom('pergunta', 'Praia ou serra para {nome}? / Praia / Serra') });
    expect(amigos.question(amigos.create(s))).toMatchObject({ kind: 'multipla', choices: ['Praia', 'Serra'] });
    expect(amigos.problem({ ...s, options: { ...s.options, kinds: ['numero'] } })).toBeTruthy();
  });
});

describe('partidas inteiras com regras sorteadas', () => {
  it('Palavra Proibida: 800', () => {
    runMany('proibida', 800, (n, seed, r) => {
      const s = setup<ProibidaOptions>('proibida', n, anyOptions('proibida', n, r), seed);
      if (proibida.problem(s)) return;
      let g = proibida.create(s);
      while (g.stage === 'segredo') g = proibida.seen(g, NOW);
      for (let i = 0; g.stage !== 'resultado'; i++) {
        must(i < 5000, 'sem fim');
        const alive = proibida.alive(g).map((p) => p.id);
        const hunter = pick(r, alive);
        const victim = g.options.style === 'cacada' ? proibida.preyOf(g, hunter) : pick(r, alive.filter((id) => id !== hunter));
        must(new Set(alive.flatMap((id) => g.banned[id]!.map((w) => w.text))).size === alive.length * g.options.words, 'duas pessoas com a mesma palavra');
        g = g.options.time && r() < 0.02 ? proibida.finish(g) : proibida.caught(g, hunter, victim, pick(r, g.banned[victim]!).text, r() < 0.8);
        if (r() < 0.1) g = resaved(g);
      }
      checkEnd(g);
    });
  });

  it('Quem Sou Eu?: 600', () => {
    runMany('quemsou', 600, (n, seed, r) => {
      const s = setup<QuemSouOptions>('quemsou', n, anyOptions('quemsou', n, r), seed);
      if (quemsou.problem(s)) return;
      let g = quemsou.create(s);
      for (let i = 0; g.stage !== 'resultado'; i++) {
        must(i < 20_000, 'sem fim');
        const stage = g.stage;
        if (g.stage === 'vez') g = quemsou.go(g, NOW);
        else if (g.stage === 'fimVez') {
          if (!quemsou.passed(g) && r() < 0.2) g = quemsou.fix(g, 0);
          g = quemsou.nextUp(g) ? quemsou.go(g, NOW) : quemsou.close(g);
        } else if (quemsou.isRace(g)) g = r() < 0.1 ? quemsou.timeUp(g, NOW) : r() < 0.3 ? quemsou.skip(g) : quemsou.hit(g);
        else if (r() < 0.4 && quemsou.canPass(g)) g = quemsou.pass(g, NOW + Math.floor(r() * 60_000));
        else g = r() < 0.1 ? quemsou.timeUp(g, NOW + 600_000) : quemsou.settle(g, r() < 0.7, NOW + Math.floor(r() * 300_000));
        if (g.stage !== stage) g = resaved(g);
      }
      checkEnd(g);
    });
  });

  it('Telefone Sem Fio e Conhece Teus Amigos?: 500 de cada', () => {
    runMany('telefone', 500, (n, seed, r) => {
      const s = setup<TelefoneOptions>('telefone', n, anyOptions('telefone', n, r), seed);
      if (telefone.problem(s)) return;
      let g = telefone.create(s);
      while (g.stage !== 'resultado') {
        if (g.stage === 'frase') g = r() < 0.2 ? telefone.swap(g) : telefone.whisper(g);
        else if (g.stage === 'mostra') g = resaved(telefone.next(g));
        else g = telefone.drawing(g) ? telefone.pass(telefone.addStroke(telefone.startDrawing(g, NOW), [1, 2, 3, 4])) : telefone.pass(g, pick(r, ['o sapo', 'uma vaca de óculos', 'nada']));
      }
      checkEnd(g);
    });
    runMany('amigos', 500, (n, seed, r) => {
      const s = setup<AmigosOptions>('amigos', n, anyOptions('amigos', n, r), seed);
      if (amigos.problem(s)) return;
      let g = amigos.create(s);
      const say = () => { const q = amigos.question(g); return q.kind === 'numero' ? String(randInt(r, 0, 20)) : q.kind === 'multipla' ? pick(r, q.choices) : pick(r, ['pizza', 'praia']); };
      while (g.stage !== 'resultado') {
        if (g.stage === 'segredo') g = r() < 0.1 ? amigos.swap(g) : amigos.answerTruth(g, say());
        else if (g.stage === 'palpites') g = g.options.answers === 'voz' ? amigos.reveal(g) : amigos.guess(g, amigos.guesser(g)!.id, say());
        else g = resaved(amigos.score(g, g.options.answers === 'voz' ? [] : amigos.autoHits(g)));
      }
      checkEnd(g);
    });
  });
});
