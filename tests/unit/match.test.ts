import { describe, expect, it } from 'vitest';
import { newClock, pauseClock, remaining, startClock } from '../../src/engine/clock';
import {
  accuse, addStroke, begin, cast, currentPlayer, decideAloud, emojiLaps, endInterrogation, endTurns, judgeGuess, needsAnswer, nextStep, nextTurn,
  openVote, proceed, registerAnswers, seen, setEmojis, undoStroke, writeGuess,
} from '../../src/engine/match';
import { alive, isHostile } from '../../src/engine/outcome';
import type { Rng } from '../../src/engine/rng';
import { ranking, recordMatch, trophies } from '../../src/engine/stats';
import { EVERYBODY, NOBODY, type Match, type MatchOptions } from '../../src/engine/types';
import { make } from './helpers';

const NOW = 1_000_000;

/** Leva a partida até a hora de votar. */
function toVote(m: Match, rng: Rng): Match {
  let x = begin(m);
  while (x.stage === 'revelacao') x = seen(x, needsAnswer(x) ? '7' : undefined);
  if (x.stage === 'registro') x = registerAnswers(x, Object.fromEntries(x.seats.map((s) => [s.player.id, 'ok'])));
  if (x.stage === 'turnos' || x.stage === 'desenho') x = endTurns(x, rng, NOW);
  if (x.stage === 'interrogatorio') x = endInterrogation(x, NOW);
  return openVote(x);
}
const roleIds = (m: Match, hostile: boolean) => m.seats.filter((s) => isHostile(s.role) === hostile).map((s) => s.player.id);

describe('revelação', () => {
  it('avança um por um e nunca volta', () => {
    let { match: m } = make('classico', 4);
    m = begin(m);
    for (let i = 0; i < 4; i++) {
      expect(m.revealIndex).toBe(i);
      m = seen(m);
    }
    expect(m.stage).toBe('discussao');
    expect(() => seen(m)).toThrow();
  });

  it('na pergunta diferente, não passa sem responder', () => {
    let { match: m } = make('pergunta', 3);
    m = begin(m);
    expect(() => seen(m, '  ')).toThrow('resposta');
    m = seen(m, ' 8 ');
    expect(m.answers.p0).toBe('8');
  });
});

describe('vitória por eliminação', () => {
  it('grupo vence ao tirar o único impostor', () => {
    const { match, rng } = make('classico', 5);
    let m = decideAloud(toVote(match, rng), [roleIds(match, true)[0]!]);
    expect(nextStep(m)).toBe('fim');
    m = proceed(m, rng, NOW);
    expect(m.outcome!.winner).toBe('grupo');
    expect(m.outcome!.winners.sort()).toEqual(roleIds(match, false).sort());
    expect(Object.values(m.outcome!.points)).toEqual([2, 2, 2, 2]);
  });

  it('com dois impostores, tirar um não encerra', () => {
    const { match, rng } = make('classico', 8, { impostors: 2 });
    const [a, b] = roleIds(match, true);
    let m = decideAloud(toVote(match, rng), [a!]);
    expect(nextStep(m)).toBe('rodada');
    m = proceed(m, rng, NOW);
    expect(m.round).toBe(2);
    expect(m.order).not.toContain(a);
    m = proceed(decideAloud(openVote(m), [b!]), rng, NOW);
    expect(m.outcome!.winner).toBe('grupo');
  });

  it('impostores vencem ao empatar em número', () => {
    const { match, rng } = make('classico', 5);
    const innocent = roleIds(match, false);
    let m = proceed(decideAloud(toVote(match, rng), [innocent[0]!]), rng, NOW);
    m = proceed(decideAloud(openVote(m), [innocent[1]!]), rng, NOW);
    expect(m.stage).toBe('discussao'); // 2 contra 1: segue
    m = proceed(decideAloud(openVote(m), [innocent[2]!]), rng, NOW);
    expect(m.outcome!.winner).toBe('impostores'); // 1 contra 1
    expect(m.outcome!.points[roleIds(match, true)[0]!]).toBe(4);
  });

  it('com três pessoas, um erro basta para o impostor', () => {
    const { match, rng } = make('classico', 3);
    const m = proceed(decideAloud(toVote(match, rng), [roleIds(match, false)[0]!]), rng, NOW);
    expect(m.outcome!.winner).toBe('impostores');
  });

  it('rodada única decide na primeira votação', () => {
    const { match, rng } = make('classico', 9, { format: 'unica', impostors: 3 });
    expect(proceed(decideAloud(toVote(match, rng), [roleIds(match, true)[1]!]), rng, NOW).outcome!.winner).toBe('grupo');
    expect(proceed(decideAloud(toVote(match, rng), [roleIds(match, false)[1]!]), rng, NOW).outcome!.winner).toBe('impostores');
  });
});

describe('palpite final', () => {
  const run = (right: boolean) => {
    const { match, rng } = make('classico', 5, { finalGuess: true });
    const id = roleIds(match, true)[0]!;
    let m = proceed(decideAloud(toVote(match, rng), [id]), rng, NOW);
    expect(m.stage).toBe('chance');
    expect(m.guess).toEqual({ by: id, text: '', right: null });
    m = judgeGuess(writeGuess(m, 'Pastel'), right);
    return m.outcome!;
  };
  it('acertou: impostor vira o jogo', () => expect(run(true).winner).toBe('impostores'));
  it('errou: grupo vence', () => expect(run(false).winner).toBe('grupo'));
  it('não aparece quando um inocente sai', () => {
    const { match, rng } = make('classico', 3, { finalGuess: true });
    expect(nextStep(decideAloud(toVote(match, rng), [roleIds(match, false)[0]!]))).toBe('fim');
  });
});

describe('votação secreta', () => {
  it('impede voto duplicado, em si mesmo e em quem saiu', () => {
    const { match, rng } = make('classico', 5, { voting: 'digital' });
    let m = toVote(match, rng);
    expect(() => cast(m, 'p0', ['p0'])).toThrow('inválido');
    m = cast(m, 'p0', ['p1']);
    expect(() => cast(m, 'p0', ['p2'])).toThrow('duplicado');
    expect(() => cast(m, 'p1', ['p2', 'p3'])).toThrow('Só um');
    expect(() => cast(m, 'zz', ['p2'])).toThrow();
  });

  it('voto em si mesmo funciona quando liberado', () => {
    const { match, rng } = make('classico', 3, { voting: 'digital', selfVote: true });
    expect(cast(toVote(match, rng), 'p0', ['p0']).vote!.ballots.p0).toEqual(['p0']);
  });

  it('conta os votos e dá ponto extra a quem acertou', () => {
    const { match, rng } = make('classico', 5, { voting: 'digital' });
    const bad = roleIds(match, true)[0]!;
    const [a, b, c, d] = roleIds(match, false);
    let m = toVote(match, rng);
    m = cast(cast(cast(cast(cast(m, a!, [bad]), b!, [bad]), c!, [bad]), d!, [a!]), bad, [a!]);
    expect(m.log[0]!.tally!.counts).toMatchObject({ [bad]: 3, [a!]: 2 });
    const o = proceed(m, rng, NOW).outcome!;
    expect(o.points).toEqual({ [a!]: 3, [b!]: 3, [c!]: 3, [d!]: 2 });
    expect(o.highlights.join()).toContain('2 votos');
  });
});

describe('empate', () => {
  const tied = (tie: MatchOptions['tie'], format: MatchOptions['format'] = 'eliminacao') => {
    const { match, rng } = make('classico', 6, { voting: 'digital', tie, format, impostors: 1 });
    let m = toVote(match, rng);
    // p0 e p1 com três votos cada.
    for (const [v, t] of [['p0', 'p1'], ['p1', 'p0'], ['p2', 'p0'], ['p3', 'p0'], ['p4', 'p1'], ['p5', 'p1']]) m = cast(m, v!, [t!]);
    expect(m.log[0]!.tally!.tie).toBe(true);
    expect(m.log[0]!.out).toBeNull();
    return { m, rng };
  };

  it('nova votação só entre os empatados, e o segundo empate não elimina ninguém', () => {
    const { m, rng } = tied('revotar');
    let x = proceed(m, rng, NOW);
    expect(x.stage).toBe('votacao');
    expect(x.vote!.candidates.sort()).toEqual(['p0', 'p1']);
    expect(x.vote!.voters).toHaveLength(6);
    for (const [v, t] of [['p0', 'p1'], ['p1', 'p0'], ['p2', 'p0'], ['p3', 'p0'], ['p4', 'p1'], ['p5', 'p1']]) x = cast(x, v!, [t!]);
    expect(nextStep(x)).toBe('rodada');
    x = proceed(x, rng, NOW);
    expect(x.round).toBe(2);
    expect(alive(x)).toHaveLength(6);
  });

  it('discussão adicional reabre a conversa com tempo correndo', () => {
    const { m, rng } = tied('discutir');
    const x = proceed(m, rng, NOW);
    expect(x.stage).toBe('discussao');
    expect(x.clock!.endsAt).toBeGreaterThan(NOW);
    expect(openVote(x).vote!.candidates).toHaveLength(6);
  });

  it('sem eliminação: próxima rodada, ou vitória do impostor na rodada única', () => {
    const a = tied('ninguem');
    expect(proceed(a.m, a.rng, NOW).round).toBe(2);
    const b = tied('ninguem', 'unica');
    expect(proceed(b.m, b.rng, NOW).outcome!.winner).toBe('impostores');
  });

  it('desacordo em voz alta também é empate', () => {
    const { match, rng } = make('classico', 5, { tie: 'revotar' });
    const m = decideAloud(toVote(match, rng), []);
    expect(proceed(m, rng, NOW).vote!.candidates).toHaveLength(5);
  });
});

describe('misterioso', () => {
  const play = (scenario: string, voting: 'verbal' | 'digital', choose: (m: Match, id: string) => string[], extra: Partial<MatchOptions> = {}) => {
    const { match, rng } = make('misterioso', 6, { scenarios: [scenario as never], voting, ...extra });
    let m = toVote(match, rng);
    if (voting === 'verbal') m = decideAloud(m, choose(m, ''));
    else for (const s of m.seats) m = cast(m, s.player.id, choose(m, s.player.id));
    return { m: proceed(m, rng, NOW), match };
  };

  it('ninguém é eliminado', () => {
    const { m } = play('um', 'verbal', (x) => [roleIds(x, true)[0]!]);
    expect(alive(m)).toHaveLength(6);
    expect(m.outcome!.winner).toBe('grupo');
  });

  it('sem impostor: vence só quem declarou isso', () => {
    const { m } = play('nenhum', 'digital', (_, id) => (id === 'p2' ? [NOBODY] : [id === 'p0' ? 'p1' : 'p0']));
    expect(m.outcome!.winners).toEqual(['p2']);
    expect(m.outcome!.points).toEqual({ p2: 4 });
  });

  it('todos impostores: a declaração certa em voz alta premia a roda', () => {
    expect(play('todos', 'verbal', () => [EVERYBODY]).m.outcome!.winners).toHaveLength(6);
    expect(play('todos', 'verbal', () => ['p1']).m.outcome!.winner).toBe('ninguem');
  });

  it('acusação múltipla exige a lista exata', () => {
    const multi = { multiAccuse: true };
    expect(play('dois', 'verbal', (x) => roleIds(x, true), multi).m.outcome!.winner).toBe('grupo');
    expect(play('dois', 'verbal', (x) => [roleIds(x, true)[0]!], multi).m.outcome!.winner).toBe('impostores');
    expect(play('dois', 'verbal', (x) => [...roleIds(x, true), roleIds(x, false)[0]!], multi).m.outcome!.winner).toBe('impostores');
  });

  it('não dá para misturar pessoa e declaração', () => {
    const { match, rng } = make('misterioso', 6, { multiAccuse: true });
    expect(() => decideAloud(toVote(match, rng), ['p0', NOBODY])).toThrow();
  });
});

describe('facções', () => {
  it('pontua por aliado certo e desconta engano', () => {
    const { match, rng } = make('faccoes', 6);
    let m = toVote(match, rng);
    const ally = (id: string) => m.seats.filter((s) => s.role === m.seats.find((x) => x.player.id === id)!.role && s.player.id !== id).map((s) => s.player.id);
    const enemy = (id: string) => m.seats.filter((s) => s.role !== m.seats.find((x) => x.player.id === id)!.role).map((s) => s.player.id);
    for (const s of match.seats) {
      const id = s.player.id;
      m = cast(m, id, id === 'p0' ? ally(id) : id === 'p1' ? [ally(id)[0]!, enemy(id)[0]!] : enemy(id));
    }
    expect(m.stage).toBe('resultado');
    expect(m.outcome!.winners).toEqual(['p0']);
    expect(m.outcome!.points).toEqual({ p0: 4, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0 });
  });
});

describe('local secreto: acusação', () => {
  it('aceita elimina na hora; recusada gasta a acusação', () => {
    const { match, rng } = make('local', 5, { finalGuess: false });
    let m = begin(match);
    while (m.stage === 'revelacao') m = seen(m);
    const bad = roleIds(m, true)[0]!;
    const [a] = roleIds(m, false);
    const refused = accuse(m, a!, bad, false);
    expect(refused.stage).toBe('turnos');
    expect(() => accuse(refused, a!, bad, true)).toThrow('já acusou');
    const x = proceed(accuse(m, a!, bad, true), rng, NOW);
    expect(x.outcome!.winner).toBe('grupo');
    expect(x.outcome!.points[a!]).toBe(3);
  });
});

describe('vezes e desenho', () => {
  it('percorre todas as voltas e abre a discussão com o tempo correndo', () => {
    const { match, rng } = make('classico', 4, { guided: true, laps: 2, timer: 60 });
    let m = begin(match);
    while (m.stage === 'revelacao') m = seen(m);
    const spoke: string[] = [];
    while (m.stage === 'turnos') {
      spoke.push(currentPlayer(m).id);
      m = nextTurn(m, rng, NOW);
    }
    expect(spoke).toHaveLength(8);
    expect(spoke.slice(0, 4).sort()).toEqual(['p0', 'p1', 'p2', 'p3']);
    expect(m.clock!.endsAt).toBe(NOW + 60_000);
  });

  it('desenho: só quem está na vez desenha, com limite, e só desfaz o próprio traço', () => {
    const { match, rng } = make('desenho', 3, { strokeLimit: 2 });
    let m = begin(match);
    while (m.stage === 'revelacao') m = seen(m);
    const me = currentPlayer(m).id;
    const other = m.order[1]!;
    expect(() => addStroke(m, { by: other, pts: [0, 0] })).toThrow('vez');
    m = addStroke(m, { by: me, pts: [0, 0] });
    m = addStroke(m, { by: me, pts: [1, 1] });
    expect(addStroke(m, { by: me, pts: [2, 2] }).strokes).toHaveLength(2);
    m = nextTurn(m, rng, NOW);
    expect(undoStroke(m).strokes).toHaveLength(2); // nova vez: não apaga o dos outros
  });
});

describe('relógio por horário real', () => {
  it('continua certo mesmo se ninguém olhar por um tempo', () => {
    let c = startClock(newClock(60)!, 0);
    expect(remaining(c, 45_000)).toBe(15_000); // sem nenhum tique no meio
    c = pauseClock(c, 45_000);
    expect(remaining(c, 999_999)).toBe(15_000);
    c = startClock(c, 1_000_000);
    expect(remaining(c, 1_010_000)).toBe(5_000);
    expect(remaining(c, 9_999_999)).toBe(0);
  });
});

describe('emojis', () => {
  it('cada volta tem os seus, e os das anteriores ficam guardados', () => {
    const { match, rng } = make('classico', 3, { guided: true, laps: 2 });
    let m = begin(match);
    for (let i = 0; i < 3; i++) m = seen(m);
    const id = currentPlayer(m).id;
    m = setEmojis(m, id, '🍎 🍌');
    m = setEmojis(m, id, '🍎');
    for (let i = 0; i < 3; i++) m = nextTurn(m, rng, NOW);
    expect(m.lap).toBe(2);
    expect(currentPlayer(m).id).toBe(id);
    expect(emojiLaps(m, id)[1] ?? '').toBe('');
    m = setEmojis(m, id, '🚗');
    expect(emojiLaps(m, id)).toEqual(['🍎', '🚗']);
  });
});

describe('estatísticas', () => {
  it('registra vitória, descoberta, injustiça e sequência', () => {
    const { match, rng } = make('classico', 3);
    const bad = roleIds(match, true)[0]!;
    const [good] = roleIds(match, false);
    const lost = proceed(decideAloud(toVote(match, rng), [good!]), rng, NOW);
    const won = proceed(decideAloud(toVote(match, rng), [bad]), rng, NOW);
    let book = recordMatch({}, lost);
    expect(book[good!]).toMatchObject({ matches: 1, wins: 0, wronglyAccused: 1 });
    expect(book[bad]).toMatchObject({ wins: 1, impostorWins: 1, caught: 0, points: 4 });
    book = recordMatch(recordMatch(book, won), won);
    expect(book[good!]).toMatchObject({ wins: 2, bestStreak: 2, streak: 2 });
    expect(book[bad]).toMatchObject({ caught: 2, streak: 0, bestStreak: 1 });
    expect(trophies(book).map((t) => t.key)).toEqual(['impostor', 'pego', 'injusticado', 'sequencia', 'presenca']);
  });

  it('empates dividem a posição', () => {
    expect(ranking({ a: { name: 'A', avatar: 0, points: 3 }, b: { name: 'B', avatar: 0, points: 5 }, c: { name: 'C', avatar: 0, points: 3 } }).map((r) => r.place)).toEqual([1, 2, 2]);
  });
});
