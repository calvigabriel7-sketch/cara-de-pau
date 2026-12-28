/** Partidas geradas pelos motores da 1.0.1 e da 1.1.0, abertas pela versão atual e jogadas até o fim. */
import { DEFAULT_CATEGORIES } from '../../src/content';
import { expect, it } from 'vitest';
import { alive, isHostile } from '../../src/engine/outcome';
import { addStroke, begin, cast, closeCount, countVote, currentPlayer, endInterrogation, endTurns, judgeGuess, needsAnswer, openVote, proceed, registerAnswers, seen } from '../../src/engine/match';
import { MODE_IDS } from '../../src/engine/modes';
import { DEFAULT_OPTIONS } from '../../src/engine/options';
import { seededRng } from '../../src/engine/rng';
import { recordMatch } from '../../src/engine/stats';
import type { Match } from '../../src/engine/types';
import { allowedTargets, nextVoter } from '../../src/engine/voting';
import { runMigrations } from '../../src/store/storage';
import * as quemsou from '../../src/games/quemsou/engine';
import { card as quemsouCard } from '../../src/games/quemsou/card';
import { GAME_MIGRATIONS, MATCH_MIGRATIONS, SETTINGS_MIGRATIONS } from '../../src/store/upgrade';
import device from './fixtures/aparelho-1.1.0.json';
import old from './fixtures/partidas-1.0.1.json';
import who200 from './fixtures/quemsou-2.0.0.json';
import who210 from './fixtures/quemsou-2.1.0.json';
import { checkEnd } from './games-kit';
import { SOURCE } from './helpers';

const open = (m: unknown) => runMigrations({ match: m }, 1, 3, MATCH_MIGRATIONS).match as Match;
const open110 = (m: unknown) => runMigrations({ match: m }, 2, 3, MATCH_MIGRATIONS).match as Match;

function finishIt(m: Match): Match {
  const rng = seededRng(5);
  for (let i = 0; m.stage !== 'resultado'; i++) {
    if (i > 200) throw new Error(`parou em ${m.stage}`);
    if (m.stage === 'regras') m = begin(m);
    else if (m.stage === 'revelacao') m = seen(m, needsAnswer(m) ? '7' : undefined);
    else if (m.stage === 'registro') m = registerAnswers(m, {});
    else if (m.stage === 'interrogatorio') m = endInterrogation(m, 0);
    else if (m.stage === 'desenho') m = endTurns(addStroke(m, { by: currentPlayer(m).id, pts: [1, 2, 3, 4] }), rng, 0);
    else if (m.stage === 'turnos') m = endTurns(m, rng, 0);
    else if (m.stage === 'discussao' || m.stage === 'mural') m = openVote(m);
    else if (m.stage === 'apuracao') m = proceed(m, rng, 0, { source: SOURCE, recent: [] });
    else if (m.stage === 'chance') m = judgeGuess(m, false);
    else if (m.stage === 'votacao') {
      const v = m.vote!;
      const bad = v.candidates.filter((id) => isHostile(m.seats.find((s) => s.player.id === id)!.role));
      const voter = nextVoter(v)!;
      if (m.options.voting === 'digital') m = cast(m, voter, [allowedTargets(v, voter, false).find((t) => bad.includes(t)) ?? allowedTargets(v, voter, false)[0]!]);
      else m = closeCount((bad.length ? bad : v.candidates).slice(0, v.slots).reduce((x, id) => countVote(x, id, 1), m));
    } else throw new Error(`etapa inesperada: ${m.stage}`);
  }
  return m;
}

for (const [name, saved] of Object.entries(old))
  it(`partida da 1.0.1 (${name}) abre e termina`, () => {
    const end = finishIt(open(saved));
    expect(end.outcome!.title).toBeTruthy();
    expect(Object.keys(recordMatch({}, end))).toHaveLength(end.seats.length);
  });

for (const [name, saved] of Object.entries(device.partidas))
  it(`partida da 1.1.0 (${name}) abre no mesmo ponto e termina`, () => {
    const before = saved as unknown as Match;
    const m = open110(saved);
    // Nada do que já aconteceu muda: só entram as configurações novas, todas preenchidas.
    expect({ ...m, options: null }).toEqual({ ...before, options: null });
    expect(m.options).toMatchObject(before.options);
    expect(Object.keys(m.options).sort()).toEqual(Object.keys(DEFAULT_OPTIONS).sort());
    const end = m.stage === 'resultado' ? m : finishIt(m);
    expect(end.outcome!.title).toBeTruthy();
    expect(Object.keys(recordMatch({}, end))).toHaveLength(end.seats.length);
  });

it('configurações da 1.1.0: o que valia para todos os modos passa a valer em cada um', () => {
  const before = device.ajustes as unknown as { shared: Record<string, unknown>; perMode: Record<string, Record<string, unknown>> };
  const now = runMigrations({ ...device.ajustes }, 2, 3, SETTINGS_MIGRATIONS) as { shared?: unknown; perMode: Record<string, Record<string, unknown>> };
  expect(now.shared).toBeUndefined();
  for (const id of MODE_IDS) expect(now.perMode[id]).toMatchObject({ ...before.shared, ...before.perMode[id] });
  const { shared: _, perMode: __, categories: ___, ...rest } = device.ajustes as Record<string, unknown>;
  expect(now).toMatchObject(rest);
});

it('categorias novas entram para quem usava todas, e ninguém perde a própria escolha', () => {
  const move = (categories: string[]) => (runMigrations({ categories }, 2, 3, SETTINGS_MIGRATIONS) as { categories: string[] }).categories;
  const old = DEFAULT_CATEGORIES.filter((id) => !['trabalho', 'infancia', 'roupas', 'corpo', 'fantasia', 'natureza'].includes(id));
  expect(old).toHaveLength(25);
  expect(new Set(move([...old, 'custom-1']))).toEqual(new Set([...DEFAULT_CATEGORIES, 'custom-1']));
  expect(move(['praia', 'custom-1'])).toEqual(['praia', 'custom-1']);
  expect(move([])).toEqual([]);
});

it('quem já tinha saído continua fora, e a votação em voz alta passa a somar no app', () => {
  const m = open(old.eliminacaoRodada2);
  expect(alive(m)).toHaveLength(8);
  expect(m.log[0]!.outs).toHaveLength(1);
  expect(m.options.voting).toBe('contagem');
});

it('com vários impostores numa votação só, a roda vota de novo pela regra nova', () => {
  for (const saved of [old.unicaVotacao, old.unicaApuracao, old.unicaChance]) {
    const m = open(saved);
    expect(m).toMatchObject({ stage: 'discussao', log: [], guess: null });
    expect(alive(m)).toHaveLength(9);
    expect(openVote(m).vote).toMatchObject({ slots: 3, limit: 3 });
  }
});

it('configurações: "Verbal" vira votos no app, e o resto fica como estava', () => {
  const move = (shared: object) => runMigrations({ theme: 'sol', shared, perMode: { classico: { format: 'eliminacao' } } }, 1, 2, SETTINGS_MIGRATIONS);
  expect(move({ voting: 'verbal', timer: 60 })).toEqual({ theme: 'sol', shared: { voting: 'contagem', timer: 60 }, perMode: { classico: { format: 'eliminacao' } } });
  expect(move({ voting: 'digital' }).shared).toEqual({ voting: 'digital' });
  expect(runMigrations({ match: null }, 1, 2, MATCH_MIGRATIONS)).toEqual({ match: null });
});

const WHO = [...Object.entries(who200).map(([k, v]) => ['2.0.0', 1, k, v] as const), ...Object.entries(who210).map(([k, v]) => ['2.1.0', 2, k, v] as const)];
for (const [version, from, name, saved] of WHO)
  it(`Quem Sou Eu? da ${version} (${name}) abre sem perder pontos e termina`, () => {
    let g = runMigrations({ game: saved }, from, 3, GAME_MIGRATIONS).game as quemsou.QuemSouState;
    expect(Object.keys(g.options).sort()).toEqual(Object.keys(quemsouCard.defaults).sort());
    expect(g).toMatchObject({ id: saved.id, order: saved.order, turn: saved.turn, points: saved.points, used: saved.used });
    if (name === 'relogioJogo') expect(g).toMatchObject({ stage: 'jogo', clock: saved.clock, seen: version === '2.0.0' ? 3 : 2 });
    if (name === 'perguntasJogo') {
      // Quem já tinha descoberto não joga de novo.
      const done = g.order.filter((id) => g.quests[id]!.done);
      expect(done).toHaveLength(1);
      expect(g.quests[done[0]!]!.ms).toBeGreaterThan(0);
      expect(g).toMatchObject({ stage: 'vez', clock: null });
    }
    for (let i = 0; g.stage !== 'resultado'; i++) {
      if (i > 60) throw new Error(`parou em ${g.stage}`);
      if (g.stage === 'vez') g = quemsou.go(g, 0);
      else if (g.stage === 'fimVez') g = quemsou.nextUp(g) ? quemsou.go(g, 0) : quemsou.close(g);
      else g = quemsou.isRace(g) ? quemsou.timeUp(quemsou.hit(g), 0) : i < 8 && quemsou.canPass(g) ? quemsou.pass(g, 40_000) : quemsou.settle(g, true, 40_000);
    }
    checkEnd(g);
  });

it('os outros jogos abertos passam sem mudança', () => {
  const game = { game: 'duvido', stage: 'apostas', lives: { a: 1 } };
  expect(runMigrations({ game }, 1, 3, GAME_MIGRATIONS)).toEqual({ game });
  expect(runMigrations({ game: null }, 1, 3, GAME_MIGRATIONS)).toEqual({ game: null });
});
