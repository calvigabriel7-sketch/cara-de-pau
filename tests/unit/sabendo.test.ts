/** Tá Sabendo?: cada modalidade nos detalhes, sorteio, ajudas, times e duelos. */
import { describe, expect, it } from 'vitest';
import { remaining } from '../../src/engine/clock';
import { seededRng } from '../../src/engine/rng';
import type { Id } from '../../src/engine/types';
import { table } from '../../src/games/sabendo/bracket';
import { QUESTIONS } from '../../src/games/sabendo/bank';
import { PACKS, seriesOf, teamsOf, type SabendoOptions } from '../../src/games/sabendo/card';
import { alive, answer, begin, canSwap, closeTeams, giveUp, moveOn, placeBet, problem, reshuffle, setLook, setMember, swapSeats, teamsReady, timeUp } from '../../src/games/sabendo/engine';
import { canHelp, HELPS_FOR, useHelp } from '../../src/games/sabendo/helps';
import { canPass, pass, passTarget } from '../../src/games/sabendo/modes/passa';
import { skip } from '../../src/games/sabendo/modes/relampago';
import { lapLevel } from '../../src/games/sabendo/modes/sobrevivencia';
import { betRange, rate } from '../../src/games/sabendo/score';
import { spokesman } from '../../src/games/sabendo/teams';
import { LEVELS, type SabendoState } from '../../src/games/sabendo/types';
import { hardest } from '../../src/games/sabendo/verdict';
import { NOW, setup } from './games-kit';
import { hit, miss, MODES, open, playOut, quiz } from './sabendo-kit';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('sorteio', () => {
  it('nenhuma pergunta se repete na partida, em nenhuma modalidade', () => {
    for (const mode of MODES) for (const seed of [1, 2, 3]) {
      const { trace } = playOut(quiz(mode, 6, {}, seed), seededRng(seed));
      const ids = trace.questions.map((q) => q.id);
      expect(new Set(ids).size, mode).toBe(ids.length);
    }
  });

  it('todos na rodada recebem o mesmo nível, e a mesma quantidade', () => {
    for (const mode of ['classico', 'passa', 'tudo', 'equipes'] as const) for (const seed of SEEDS.slice(0, 12)) {
      const { trace, end } = playOut(quiz(mode, 6, { helpSwap: 0, helpCat: 0, broke: 'resgate', tiebreak: false }, seed), seededRng(seed));
      const rounds = Map.groupBy(trace.questions, (q) => q.round);
      for (const [r, qs] of rounds) expect(new Set(qs.map((q) => q.level)).size, `${mode} ${seed} rodada ${r}`).toBe(1);
      const each = Object.values(Object.groupBy(trace.questions, (q) => q.by)).map((x) => x!.length);
      expect(new Set(each), mode).toEqual(new Set([end.options.rounds]));
    }
  });

  it('com poucas perguntas de um nível, a rodada inteira muda junta', () => {
    // Só uma categoria: as fáceis acabam antes do fim, e ninguém fica com uma difícil sozinho.
    const { trace } = playOut(quiz('classico', 10, { packs: ['gerais'], rounds: 7, helpSwap: 0 }, 3), seededRng(3));
    for (const [r, qs] of Map.groupBy(trace.questions, (q) => q.round)) expect(new Set(qs.map((q) => q.level)).size, `rodada ${r}`).toBe(1);
  });

  it('a posição da certa não segue padrão: as quatro saem por igual e sem sequência viciada', () => {
    const at = [0, 0, 0, 0];
    let same = 0, total = 0, before = -1;
    for (const seed of SEEDS) for (const q of playOut(quiz('classico', 8, { rounds: 10, helpSwap: 0 }, seed), seededRng(seed)).trace.questions) {
      at[q.right]!++;
      if (q.right === before) same++;
      before = q.right;
      total++;
    }
    expect(total).toBe(3200);
    const chi = at.reduce((s, n) => s + (n - total / 4) ** 2 / (total / 4), 0);
    expect(chi, at.join()).toBeLessThan(16.3); // 3 graus de liberdade, p = 0,001
    expect(same / total).toBeGreaterThan(0.21);
    expect(same / total).toBeLessThan(0.29);
  });

  it('só sai o que foi marcado', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const { trace } = playOut(quiz('classico', 4, { packs: ['futebol', 'musica'], difficulty: 'dificil', helpSwap: 0 }, seed), seededRng(seed));
      for (const q of trace.questions) { expect(['futebol', 'musica']).toContain(q.cat); expect(q.level).toBe('dificil'); }
    }
  });

  it('as categorias se revezam', () => {
    const { trace } = playOut(quiz('classico', 8, { rounds: 10, helpCat: 0 }, 4), seededRng(4));
    expect(new Set(trace.questions.map((q) => q.cat)).size).toBeGreaterThanOrEqual(20);
    for (const [i, q] of trace.questions.entries()) if (i) expect(q.cat).not.toBe(trace.questions[i - 1]!.cat);
  });

  it('o que saiu nas últimas partidas só volta quando o novo acaba, e volta do mais antigo', () => {
    const many = QUESTIONS.filter((_, i) => i % 3).map((q) => q.id);
    for (const q of playOut(quiz('classico', 8, { rounds: 10 }, 9, { recent: many }), seededRng(9)).trace.questions) expect(many).not.toContain(q.id);
    // Em uma categoria só, uma já vista sai apenas quando acabaram as inéditas daquele nível.
    const futebol = QUESTIONS.filter((q) => q.cat === 'futebol').map((q) => q.id);
    const seen = futebol.slice(0, 50);
    const unseen = (level: string) => QUESTIONS.filter((q) => q.cat === 'futebol' && q.level === level && !seen.includes(q.id)).map((q) => q.id);
    const { trace } = playOut(quiz('classico', 4, { packs: ['futebol'], rounds: 5 }, 9, { recent: seen }), seededRng(9));
    trace.questions.forEach((q, i) => {
      if (seen.includes(q.id)) expect(unseen(q.level).filter((id) => !trace.questions.slice(0, i).some((x) => x.id === id))).toEqual([]);
    });
    // Tudo já visto: ainda dá para jogar, sem repetir dentro da partida.
    const all = playOut(quiz('classico', 4, { packs: ['futebol'], rounds: 5, helpSwap: 0 }, 9, { recent: futebol }), seededRng(9)).trace.questions.map((q) => q.id);
    expect(new Set(all).size).toBe(20);
  });

  it('categoria esgotada no meio da partida recicla sem travar', () => {
    const { end } = playOut(quiz('relampago', 10, { packs: ['futebol'], difficulty: 'especialista', run: 300 }, 2), seededRng(2));
    expect(end.outcome).toBeTruthy();
  });

  it('a primeira rodada misturada é tranquila, e cada bloco de cinco tem todos os tons', () => {
    for (const seed of SEEDS) {
      const { plan } = quiz('classico', 4, { rounds: 10 }, seed);
      expect(plan[0]).toBe('facil');
      expect([...plan.slice(0, 5)].sort()).toEqual(['dificil', 'facil', 'facil', 'medio', 'medio']);
      expect(plan.slice(5)).toContain('especialista');
    }
  });
});

describe('Quiz Clássico', () => {
  it('acerto soma, erro tira, e a vez anda', () => {
    let g = open(quiz('classico', 3, { points: 20, penalty: 10, rounds: 2 }));
    expect(g.q!.by).toBe('p0');
    g = hit(g);
    expect(g).toMatchObject({ stage: 'resposta', score: { p0: 20 }, q: { result: 'certo', gain: 20 } });
    g = miss(open(g));
    expect(g).toMatchObject({ score: { p0: 20, p1: -10 }, q: { by: 'p1', result: 'errado', gain: -10 } });
    g = timeUp(open(g), NOW);
    expect(g.q).toMatchObject({ by: 'p2', result: 'tempo' });
    expect(open(g)).toMatchObject({ round: 2, q: { by: 'p0' } });
  });

  it('a mesma resposta não conta duas vezes', () => {
    const g = hit(open(quiz('classico', 2)));
    expect(answer(g, g.q!.right, NOW)).toBe(g);
    expect(timeUp(g, NOW)).toBe(g);
  });

  it('extra por rapidez vai de metade a mais até nada', () => {
    const g = open(quiz('classico', 2, { speed: true, time: 20, points: 10 }));
    expect(answer(g, g.q!.right, NOW).score['p0']).toBe(15);
    expect(answer(g, g.q!.right, NOW + 10_000).score['p0']).toBe(13);
    expect(answer(g, g.q!.right, NOW + 20_000).score['p0']).toBe(10);
  });

  it('nível multiplica quando ligado', () => {
    for (const [difficulty, n] of [['facil', 10], ['medio', 15], ['dificil', 20], ['especialista', 30]] as const) expect(hit(open(quiz('classico', 2, { mult: true, difficulty }))).score['p0']).toBe(n);
  });

  it('empate no topo com desempate: só os empatados continuam, até um ficar na frente', () => {
    let g = quiz('classico', 3, { rounds: 1, tiebreak: true });
    g = hit(open(g)); g = hit(open(g)); g = miss(open(g));
    g = open(g);
    expect(g).toMatchObject({ extra: true, order: ['p0', 'p1'], q: { by: 'p0' } });
    g = hit(g); g = hit(open(g)); g = hit(open(g)); g = miss(open(g));
    g = moveOn(g);
    expect(g.outcome).toMatchObject({ winners: ['p0'], ranking: [['p0'], ['p1'], ['p2']] });
  });

  it('sem desempate, dividem o primeiro lugar', () => {
    let g = quiz('classico', 2, { rounds: 1 });
    g = moveOn(hit(open(hit(open(g)))));
    expect(g.outcome).toMatchObject({ winners: ['p0', 'p1'], ranking: [['p0', 'p1']] });
  });

  it('ninguém pontuou: sem vencedor', () => {
    let g = quiz('classico', 2, { rounds: 1 });
    g = moveOn(miss(open(miss(open(g)))));
    expect(g.outcome).toMatchObject({ winners: [], ranking: [], tone: 'queda' });
  });
});

describe('Passa a Vez', () => {
  it('a mesma pergunta anda para o próximo e o acerto vale o extra', () => {
    let g = open(quiz('passa', 4, { points: 10, passBonus: 5, passCost: 2, passes: 3 }));
    const { id } = g.q!;
    expect(passTarget(g)).toBe('p1');
    g = pass(g, NOW);
    expect(g).toMatchObject({ passes: 1, score: { p0: -2 }, q: { id, by: 'p1', from: 'p0' } });
    expect(hit(g).score).toMatchObject({ p0: -2, p1: 15 });
  });

  it('respeita o limite e nunca volta para quem já passou', () => {
    for (const [n, passes] of [[2, 5], [3, 10], [5, 2], [6, 1]] as const) {
      let g = open(quiz('passa', n, { passes }));
      const seen = new Set([g.q!.by]);
      while (canPass(g)) { g = pass(g, NOW); expect(seen.has(g.q!.by)).toBe(false); seen.add(g.q!.by); }
      expect(seen.size).toBe(Math.min(passes, n - 1) + 1);
      expect(pass(g, NOW)).toBe(g);
    }
  });

  it('quem ficou com ela pode dizer que ninguém sabe: aparece a resposta, sem castigo', () => {
    let g = open(quiz('passa', 3, { passes: 2, penalty: 10 }));
    expect(giveUp(g, NOW)).toBe(g);
    g = giveUp(pass(pass(g, NOW), NOW), NOW);
    expect(g).toMatchObject({ stage: 'resposta', score: { p0: 0, p1: 0, p2: 0 }, q: { result: 'ninguem' } });
    // A próxima é de quem vem depois do dono da pergunta, não de quem ficou com ela.
    expect(open(g).q!.by).toBe('p1');
  });

  it('acabou o tempo de decidir: passa sozinho, e no fim da linha revela', () => {
    let g = open(quiz('passa', 3, { passes: 1, time: 15 }));
    g = timeUp(g, NOW + 15_000);
    expect(g).toMatchObject({ stage: 'pergunta', q: { by: 'p1' } });
    expect(remaining(g.clock!, NOW + 15_000)).toBe(15_000);
    expect(timeUp(g, NOW + 30_000)).toMatchObject({ stage: 'resposta', q: { result: 'tempo' } });
  });
});

describe('Duelo', () => {
  const fight = (g: SabendoState) => g.bracket!.phases.at(-1)!.find((f) => !f.winner)!;

  it('melhor de 3 acaba assim que não dá mais para alcançar', () => {
    let g = quiz('duelo', 2, { series: 3 });
    const a = fight(g).a;
    let n = 0;
    while (g.stage !== 'resultado') {
      g = open(g);
      g = g.q!.by === a ? hit(g) : miss(g);
      n++;
      const more = g.bracket!.phases[0]![0]!.winner === null;
      g = more ? g : moveOn(g);
    }
    expect(n).toBe(4);
    expect(g.outcome).toMatchObject({ winners: [a], points: { [a]: 1 } });
  });

  it('os dois respondem à mesma categoria e nível em cada rodada, e se alternam em começar', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      let g = quiz('duelo', 2, { series: 7, helpSwap: 0 }, seed);
      let firsts = 0;
      for (let r = 0; r < 3; r++) {
        g = open(g);
        const one = g.q!;
        if (one.by === g.bracket!.phases[0]![0]!.a) firsts++;
        g = open(hit(g));
        expect([g.q!.cat, g.q!.level]).toEqual([one.cat, one.level]);
        expect(g.q!.by).not.toBe(one.by);
        g = hit(g);
      }
      expect([1, 2]).toContain(firsts);
    }
  });

  it('empatou: perguntas extras aos pares até um errar sozinho', () => {
    let g = quiz('duelo', 2, { series: 0, best: 1 });
    const { a, b } = fight(g);
    for (let i = 0; i < 6; i++) g = hit(open(g));
    expect(g.bracket!.phases[0]![0]!.winner).toBeNull();
    for (let i = 0; i < 2; i++) { g = open(g); g = g.q!.by === a ? miss(g) : hit(g); }
    expect(g.bracket!.phases[0]![0]!.winner).toBe(b);
  });

  it('mata-mata de 2 a 24 pessoas: n menos 1 duelos, cada um perde uma vez, menos quem vence', () => {
    for (let n = 2; n <= 24; n++) {
      const { end } = playOut(quiz('duelo', n, { cup: 'mata', series: 0, best: 1 }, n), seededRng(n));
      const fights = end.bracket!.phases.flat();
      expect(fights.length, `${n}`).toBe(n - 1);
      const lost = fights.map((f) => (f.winner === f.a ? f.b : f.a));
      expect(new Set(lost).size).toBe(n - 1);
      expect(lost).not.toContain(end.outcome!.winners[0]);
      expect(end.bracket!.names.at(-1)).toBe(n === 2 ? 'Duelo único' : 'Final');
    }
  });

  it('todos contra todos: cada par se enfrenta uma vez, e empate no topo vira desempate', () => {
    let playoffs = 0;
    for (const seed of SEEDS) {
      const n = 3 + (seed % 5);
      const { end } = playOut(quiz('duelo', n, { cup: 'todos', series: 0, best: 1 }, seed), seededRng(seed));
      const pairs = end.bracket!.phases[0]!.map((f) => [f.a, f.b].sort().join('-'));
      expect(new Set(pairs).size).toBe((n * (n - 1)) / 2);
      if (end.bracket!.playoff) playoffs++;
      const t = table(end.bracket!, end.order);
      expect(t[0]!.won).toBe(Math.max(...t.map((x) => x.won)));
      expect(end.outcome!.winners).toHaveLength(1);
      if (!end.bracket!.playoff) expect(end.outcome!.winners).toEqual([t[0]!.id]);
    }
    expect(playoffs).toBeGreaterThan(0);
  });

  it('quem ganha fica: todos desafiam uma vez, na ordem', () => {
    const { end } = playOut(quiz('duelo', 6, { cup: 'fila', series: 3 }, 5), seededRng(5));
    const f = end.bracket!.phases.map((p) => p[0]!);
    expect(f).toHaveLength(5);
    for (let i = 1; i < f.length; i++) expect(f[i]!.a).toBe(f[i - 1]!.winner);
    expect(end.outcome!.winners).toEqual([f.at(-1)!.winner]);
  });

  it('a roda escolhe quem enfrenta quem, só antes da primeira pergunta', () => {
    let g = quiz('duelo', 4, { pairing: 'manual', cup: 'mata' });
    expect(canSwap(g)).toBe(true);
    expect(g.bracket!.phases[0]!.map((f) => [f.a, f.b])).toEqual([['p0', 'p1'], ['p2', 'p3']]);
    g = swapSeats(g, 'p1', 'p2');
    expect(g.bracket!.phases[0]!.map((f) => [f.a, f.b])).toEqual([['p0', 'p2'], ['p1', 'p3']]);
    g = open(g);
    expect(['p0', 'p2']).toContain(g.q!.by);
    expect(canSwap(g)).toBe(false);
    expect(canSwap(quiz('duelo', 4, { pairing: 'sorteio' }))).toBe(false);
  });

  it('todos contra todos grande demais é recusado com explicação', () => {
    expect(problem(setup<SabendoOptions>('sabendo', 20, { mode: 'duelo', cup: 'todos' }))).toMatch(/190 duelos/);
    expect(problem(setup<SabendoOptions>('sabendo', 20, { mode: 'duelo', cup: 'mata' }))).toBeNull();
  });
  it('tamanho personalizado', () => expect(seriesOf({ series: 0, best: 11 })).toBe(11));
});

describe('Tudo ou Nada', () => {
  it('antes da aposta só aparecem categoria e nível; a pergunta ainda nem foi sorteada', () => {
    const g = quiz('tudo', 3);
    expect(g).toMatchObject({ stage: 'aposta', q: null });
    expect(PACKS.map((p) => p.id)).toContain(g.up.cat);
    const asked = placeBet(g, 10, NOW);
    expect([asked.q!.cat, asked.q!.level]).toEqual([g.up.cat, g.up.level]);
  });

  it('ganha com o multiplicador do nível, perde só o que arriscou', () => {
    const g = quiz('tudo', 2, { difficulty: 'dificil', start: 100, finale: false });
    expect(hit(placeBet(g, 40, NOW)).score['p0']).toBe(180);
    expect(miss(placeBet(g, 40, NOW)).score['p0']).toBe(60);
    expect(timeUp(placeBet(g, 40, NOW), NOW + 99_000).score['p0']).toBe(60);
  });

  it('limites: mínimo, máximo, tudo, e nunca mais do que tem', () => {
    const g = quiz('tudo', 2, { start: 200, minBet: 20, maxBet: 50, allIn: true });
    expect(betRange(g, 'p0')).toEqual({ min: 20, max: 50, all: 200 });
    for (const bad of [0, 19, 51, 199, 201, 20.5, NaN]) expect(() => placeBet(g, bad, NOW), `${bad}`).toThrow();
    for (const ok of [20, 50, 200]) expect(placeBet(g, ok, NOW).bet).toBe(ok);
    expect(() => placeBet(quiz('tudo', 2, { start: 200, maxBet: 50, allIn: false }), 200, NOW)).toThrow();
    expect(betRange({ ...g, score: { p0: 5, p1: 9 } }, 'p0')).toEqual({ min: 5, max: 5, all: 5 });
  });

  it('zerou e sai: a vez não passa mais por ele, e sobrar um encerra', () => {
    let g = quiz('tudo', 3, { broke: 'sai', start: 100, rounds: 5 });
    g = miss(placeBet(g, 100, NOW));
    expect(g.outAt).toEqual({ p0: 1 });
    g = hit(open(g)); g = hit(open(g));
    g = open(g);
    expect(g.q!.by).toBe('p1');
    g = hit(g);
    g = moveOn(g);
    g = moveOn(miss(placeBet(g, betRange(g, 'p2').all!, NOW)));
    expect(g.outcome).toMatchObject({ winners: ['p1'], ranking: [['p1'], ['p2'], ['p0']] });
  });

  it('zerou e tenta voltar: pergunta de resgate vale o dobro do mínimo e errar não custa', () => {
    let g = quiz('tudo', 2, { broke: 'resgate', start: 100, minBet: 10, rounds: 3 });
    g = miss(placeBet(g, 100, NOW));
    g = hit(open(g));
    g = moveOn(g);
    expect(g).toMatchObject({ stage: 'vez', round: 2 });
    g = begin(g, NOW);
    expect(g.q!.rescue).toBe(true);
    expect(miss(g).score['p0']).toBe(0);
    expect(hit(g).score['p0']).toBe(20);
  });

  it('rodada final é difícil e sem limite', () => {
    let g = quiz('tudo', 2, { rounds: 2, maxBet: 50, allIn: false, start: 200, finale: true });
    g = moveOn(hit(open(hit(open(g)))));
    expect(g).toMatchObject({ round: 2, up: { level: 'dificil' } });
    expect(betRange(g, 'p0').max).toBe(g.score['p0']);
  });
});

describe('Relâmpago', () => {
  it('a próxima entra na hora, com o mesmo relógio', () => {
    let g = open(quiz('relampago', 2, { run: 60, points: 10 }));
    const { endsAt } = g.clock!;
    const first = g.q!.id;
    g = hit(g, NOW + 3000);
    expect(g).toMatchObject({ stage: 'pergunta', score: { p0: 10 }, clock: { endsAt } });
    expect(g.q!.id).not.toBe(first);
  });

  it('erro: segue, perde metade ou perde cinco segundos', () => {
    const at = (wrong: 'nada' | 'pontos' | 'tempo') => miss(open(quiz('relampago', 2, { wrong, points: 10, run: 60 })), NOW + 1000);
    expect(at('nada')).toMatchObject({ score: { p0: 0 }, clock: { endsAt: NOW + 60_000 } });
    expect(at('pontos').score['p0']).toBe(-5);
    expect(remaining(at('tempo').clock!, NOW + 1000)).toBe(54_000);
  });

  it('erro nos últimos segundos com castigo de tempo encerra a vez', () => {
    const g = miss(open(quiz('relampago', 2, { wrong: 'tempo', run: 30 })), NOW + 27_000);
    expect(g.stage).toBe('volta');
  });

  it('pular troca de pergunta sem contar resposta, e só quando pode', () => {
    const g = open(quiz('relampago', 2, { skip: true }));
    expect(skip(g, NOW)).toMatchObject({ tally: { p0: { asked: 0, skipped: 1 } } });
    const no = open(quiz('relampago', 2, { skip: false }));
    expect(skip(no, NOW)).toBe(no);
  });

  it('a sequência de níveis é a mesma para todos', () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const { trace } = playOut(quiz('relampago', 4, { difficulty: 'misturado', skip: false }, seed), seededRng(seed), () => 0.7);
      const lists = Object.values(Object.groupBy(trace.questions, (q) => q.by)).map((x) => x!.map((q) => q.level));
      const short = Math.min(...lists.map((l) => l.length));
      for (const l of lists) expect(l.slice(0, short)).toEqual(lists[0]!.slice(0, short));
    }
  });

  it('acabou o tempo: resumo, próxima pessoa e, no fim, a comparação', () => {
    let g = timeUp(hit(open(quiz('relampago', 2))), NOW + 60_000);
    expect(g.stage).toBe('volta');
    g = moveOn(g);
    expect(g).toMatchObject({ stage: 'vez', turn: 1 });
    g = moveOn(timeUp(miss(begin(g, NOW)), NOW + 60_000));
    expect(g.outcome).toMatchObject({ winners: ['p0'], quiz: { p0: { asked: 1, right: 1 }, p1: { asked: 1, right: 0 } } });
  });

  it('empate em pontos se decide por quem errou menos', () => {
    let g = open(quiz('relampago', 2));
    g = miss(hit(g));
    g = moveOn(timeUp(g, NOW + 60_000));
    g = moveOn(timeUp(hit(begin(g, NOW)), NOW + 60_000));
    expect(g.outcome!.winners).toEqual(['p1']);
  });
});

describe('Sobrevivência', () => {
  it('erro custa uma vida; sem vidas, sai e a vez não passa mais por ele', () => {
    let g = quiz('sobrevivencia', 3, { lives: 1 });
    g = miss(open(g));
    expect(g).toMatchObject({ lives: { p0: 0 }, outAt: { p0: 1 } });
    g = hit(open(g)); g = hit(open(g));
    expect(alive(g)).toEqual(['p1', 'p2']);
    const { trace } = playOut(g, seededRng(3));
    expect(trace.questions.every((q) => q.by !== 'p0')).toBe(true);
  });

  it('o último vence, e a colocação segue a ordem de saída', () => {
    for (const seed of SEEDS) {
      const { end } = playOut(quiz('sobrevivencia', 2 + (seed % 9), { lives: 1 + (seed % 3), heal: seed % 2 === 0 }, seed), seededRng(seed));
      expect(alive(end)).toEqual(end.outcome!.winners);
      const outs = end.outcome!.ranking.slice(1).map((ids) => end.outAt[ids[0]!]!);
      expect([...outs].sort((a, b) => b - a)).toEqual(outs);
    }
  });

  it('os últimos caem juntos: voltam com uma vida e decidem', () => {
    let g = quiz('sobrevivencia', 2, { lives: 1 });
    g = open(miss(open(miss(open(g)))));
    expect(g).toMatchObject({ round: 2, lives: { p0: 1, p1: 1 }, outAt: {}, extra: true });
  });

  it('quem ainda não respondeu na volta tem a mesma chance de cair', () => {
    let g = quiz('sobrevivencia', 2, { lives: 1 });
    g = open(miss(open(g)));
    // Só sobrou p1, mas ele ainda responde nesta volta.
    expect(g).toMatchObject({ stage: 'pergunta', q: { by: 'p1' } });
    expect(moveOn(hit(g)).outcome!.winners).toEqual(['p1']);
  });

  it('fica mais difícil a cada duas voltas, a partir de onde começou', () => {
    const g = quiz('sobrevivencia', 3, { difficulty: 'facil', rise: true });
    expect([1, 2, 3, 4, 5, 6, 7, 8, 12].map((n) => LEVELS.indexOf(lapLevel(g, n)))).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 3]);
    const flat = quiz('sobrevivencia', 3, { difficulty: 'medio', rise: false });
    expect([1, 5, 9].map((n) => lapLevel(flat, n))).toEqual(['medio', 'medio', 'medio']);
  });

  it('três acertos seguidos devolvem uma vida, sem passar do total', () => {
    let g = quiz('sobrevivencia', 2, { lives: 2, heal: true });
    const both = (a: typeof hit) => { g = a(open(g)); g = hit(open(g)); };
    both(miss); both(hit); both(hit);
    expect(g.lives['p0']).toBe(1);
    g = hit(open(g));
    expect(g).toMatchObject({ lives: { p0: 2 }, q: { healed: true } });
    expect(g.lives['p1']).toBe(2);
  });
});

describe('Quiz em Equipes', () => {
  it('divide sem deixar ninguém de fora, com no máximo uma pessoa de diferença', () => {
    for (let n = 4; n <= 24; n++) for (const forming of ['sorteio', 'equilibrada'] as const) for (const teams of [2, 3, 4, 6]) {
      const g = quiz('equipes', n, { teams, forming }, n);
      const sizes = g.sides.map((s) => s.members.length);
      expect(g.sides).toHaveLength(teamsOf({ teams }, n));
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
      expect(g.sides.flatMap((s) => s.members).sort()).toEqual(g.players.map((p) => p.id).sort());
      expect(new Set(g.sides.map((s) => s.paper)).size).toBe(g.sides.length);
    }
  });

  it('montar à mão: muda de time, nome e cor; time vazio não começa', () => {
    let g = quiz('equipes', 4, { forming: 'manual' });
    const [a, b] = g.sides.map((s) => s.id) as [Id, Id];
    for (const p of g.players) g = setMember(g, p.id, a);
    expect(teamsReady(g)).toBe(false);
    expect(closeTeams(g)).toBe(g);
    g = setMember(g, 'p3', b);
    expect(teamsReady(g)).toBe(true);
    g = setLook(g, a, { name: '  Os   Bons ' });
    expect(g.sides[0]!.name).toBe('Os Bons');
    g = setLook(g, b, { name: 'os bons' });
    expect(g.sides[1]!.name).not.toMatch(/bons/i);
    const [ca, cb] = g.sides.map((s) => s.paper);
    g = setLook(g, a, { paper: cb! });
    expect(g.sides.map((s) => s.paper)).toEqual([cb, ca]);
    expect(reshuffle(g).sides.map((s) => s.members.length)).toEqual([2, 2]);
  });

  it('de novo com a mesma turma: nomes e cores continuam', () => {
    let g = quiz('equipes', 6, { teams: 2 });
    g = setLook(g, 'time1', { name: 'Tias', paper: 'rosa' });
    const again = quiz('equipes', 6, { teams: 2 }, 8, { before: g });
    expect(again.sides[0]).toMatchObject({ name: 'Tias', paper: 'rosa' });
    expect(quiz('equipes', 6, { teams: 3 }, 8, { before: g }).sides[0]!.name).toBe('Saci');
  });

  it('conversa primeiro, responde depois; só o segundo relógio encerra', () => {
    let g = open(quiz('equipes', 4, { talk: 30, time: 15 }));
    expect(g).toMatchObject({ talking: true, clock: { total: 30_000 } });
    expect(answer(g, 0, NOW)).toBe(g);
    g = timeUp(g, NOW + 30_000);
    expect(g).toMatchObject({ stage: 'pergunta', talking: false, clock: { total: 15_000 } });
    expect(timeUp(g, NOW + 45_000).q).toMatchObject({ steal: true });
  });

  it('errou: o próximo time tenta a mesma, sem a resposta errada, por metade', () => {
    let g = open(quiz('equipes', 4, { talk: 0, points: 10, penalty: 5, steal: true, mult: false }));
    const { id, by } = g.q!;
    const wrong = [0, 1, 2, 3].find((i) => i !== g.q!.right)!;
    g = answer(g, wrong, NOW);
    expect(g).toMatchObject({ stage: 'pergunta', score: { [by]: -5 }, q: { id, steal: true, gone: [wrong] } });
    expect(g.q!.by).not.toBe(by);
    expect(answer(g, wrong, NOW)).toBe(g);
    expect(hit(g).score[g.q!.by]).toBe(5);
    expect(miss(g).score[g.q!.by]).toBe(0);
    // A rodada segue a ordem dos times, com ou sem roubo.
    expect(open(hit(g)).q!.by).toBe('time2');
  });

  it('última rodada em dobro, e o time inteiro divide o resultado', () => {
    let g = quiz('equipes', 5, { rounds: 1, finale: true, points: 10, steal: false, talk: 0 });
    g = hit(open(g));
    expect(g.score['time1']).toBe(20);
    g = moveOn(miss(open(g)));
    expect([...g.outcome!.winners].sort()).toEqual([...g.sides[0]!.members].sort());
    expect(g.outcome!.ranking.map((x) => x.length)).toEqual(g.sides.map((s) => s.members.length));
    // Resposta de time não entra na conta de acertos de ninguém.
    expect(g.outcome!.quiz).toEqual({});
  });

  it('quem toca na tela pelo time se reveza', () => {
    const side = quiz('equipes', 6, { teams: 2 }).sides[0]!;
    expect(new Set([1, 2, 3].map((r) => spokesman(side, r))).size).toBe(3);
  });
});

describe('ajudas', () => {
  const all = { helpHalf: 1, helpFriend: 1, helpSwap: 1, helpDouble: 1, helpTime: 1, helpCat: 1, helpLife: 1, lives: 3 };

  it('cada modalidade só recebe as que fazem sentido nela', () => {
    for (const mode of MODES) {
      const g = quiz(mode, 6, all);
      for (const h of Object.values(g.helps)) expect(Object.keys(h).sort()).toEqual([...HELPS_FOR[mode]].sort());
    }
    expect(HELPS_FOR.relampago).not.toContain('amigo');
    expect(MODES.filter((m) => HELPS_FOR[m].includes('vida'))).toEqual(['sobrevivencia']);
  });

  it('tirar duas: fica a certa e uma errada, e gasta', () => {
    for (const seed of SEEDS) {
      const g = useHelp(open(quiz('classico', 2, all, seed)), 'metade', NOW);
      expect(g.q!.gone).toHaveLength(2);
      expect(g.q!.gone).not.toContain(g.q!.right);
      expect(canHelp(g, 'metade')).toBe(false);
      expect(answer(g, g.q!.gone[0]!, NOW)).toBe(g);
    }
  });

  it('trocar: outra pergunta do mesmo nível, com o tempo cheio', () => {
    for (const seed of SEEDS) {
      const g = open(quiz('classico', 2, { ...all, difficulty: 'dificil', time: 30 }, seed));
      const next = useHelp(g, 'trocar', NOW + 20_000);
      expect(next.q!.id).not.toBe(g.q!.id);
      expect(next.q).toMatchObject({ level: 'dificil', by: g.q!.by });
      expect(remaining(next.clock!, NOW + 20_000)).toBe(30_000);
    }
  });

  it('dobro: vale para o acerto e é escolhido antes; não dobra o castigo', () => {
    const g = useHelp(open(quiz('classico', 2, { ...all, points: 10, penalty: 5 })), 'dobrar', NOW);
    expect(hit(g).score['p0']).toBe(20);
    expect(miss(g).score['p0']).toBe(-5);
    expect(useHelp(hit(g), 'metade', NOW).q!.gone).toEqual([]);
  });

  it('dobro continua valendo depois de trocar a pergunta', () => {
    const g = useHelp(useHelp(open(quiz('classico', 2, all)), 'dobrar', NOW), 'trocar', NOW);
    expect(g.q!.double).toBe(true);
  });

  it('mais tempo e amigo esticam o relógio; sem relógio, "mais tempo" nem aparece', () => {
    const g = open(quiz('classico', 2, { ...all, time: 30 }));
    expect(remaining(useHelp(g, 'tempo', NOW).clock!, NOW)).toBe(45_000);
    const asked = useHelp(g, 'amigo', NOW, 'p1');
    expect(asked.q!.friend).toBe('p1');
    expect(remaining(asked.clock!, NOW)).toBe(50_000);
    expect(canHelp(open(quiz('classico', 2, { ...all, time: 0 })), 'tempo')).toBe(false);
  });

  it('categoria: escolhida antes, vale só para a própria pergunta', () => {
    let g = quiz('classico', 2, all);
    g = useHelp(g, 'categoria', NOW, 'musica');
    g = begin(g, NOW);
    expect(g.q!.cat).toBe('musica');
    expect(moveOn(hit(g)).up.cat).toBeNull();
  });

  it('vida: só quando já perdeu, e nunca passa do total', () => {
    let g = quiz('sobrevivencia', 2, all);
    expect(canHelp(g, 'vida')).toBe(false);
    g = moveOn(hit(open(miss(open(g)))));
    expect(g.lives['p0']).toBe(2);
    g = useHelp(g, 'vida', NOW);
    expect(g.lives['p0']).toBe(3);
    expect(canHelp(g, 'vida')).toBe(false);
  });

  it('quem recebe a pergunta passada usa as próprias ajudas', () => {
    let g = open(quiz('passa', 3, all));
    g = useHelp(g, 'dobrar', NOW);
    g = pass(g, NOW);
    expect(g.q!.double).toBeUndefined();
    expect(g.helps['p0']!.dobrar).toBe(0);
    expect(g.helps['p1']!.dobrar).toBe(1);
  });
});

describe('resultado', () => {
  it('números de cada um: respostas, acertos, tempo, categorias e o que ninguém acertou', () => {
    let g = quiz('classico', 2, { rounds: 2, difficulty: 'misturado' });
    g = answer(open(g), 0, NOW + 4000);
    g = miss(open(g)); g = hit(open(g)); g = miss(open(g));
    const t = g.tally['p1']!;
    expect(t).toMatchObject({ asked: 2, right: 0 });
    expect(rate(t)).toBe(0);
    expect(hardest(g).length).toBeGreaterThanOrEqual(2);
    g = moveOn(g);
    expect(g.outcome!.quiz!['p1']).toMatchObject({ asked: 2, right: 0 });
    expect(g.outcome!.variant).toBe('Quiz Clássico');
    expect(Object.values(g.outcome!.quiz!['p0']!.cats).reduce((n, [a]) => n + a, 0)).toBe(2);
  });

  it('errada por um e certa por outro não entra nas mais difíceis', () => {
    let g = open(quiz('equipes', 4, { talk: 0, steal: true }));
    g = miss(g);
    expect(g.missed).toHaveLength(1);
    expect(hit(g).missed).toHaveLength(0);
  });
});
