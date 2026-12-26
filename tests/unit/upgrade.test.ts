/** Partidas geradas pelo motor da 1.0.1, abertas pela versão atual e jogadas até o fim. */
import { expect, it } from 'vitest';
import { alive, isHostile } from '../../src/engine/outcome';
import { cast, closeCount, countVote, endTurns, judgeGuess, openVote, proceed } from '../../src/engine/match';
import { seededRng } from '../../src/engine/rng';
import { recordMatch } from '../../src/engine/stats';
import type { Match } from '../../src/engine/types';
import { allowedTargets, nextVoter } from '../../src/engine/voting';
import { runMigrations } from '../../src/store/storage';
import { MATCH_MIGRATIONS, SETTINGS_MIGRATIONS } from '../../src/store/upgrade';
import old from './fixtures/partidas-1.0.1.json';
import { SOURCE } from './helpers';

const open = (m: unknown) => runMigrations({ match: m }, 1, 2, MATCH_MIGRATIONS).match as Match;

function finishIt(m: Match): Match {
  const rng = seededRng(5);
  for (let i = 0; m.stage !== 'resultado'; i++) {
    if (i > 200) throw new Error(`parou em ${m.stage}`);
    if (m.stage === 'turnos') m = endTurns(m, rng, 0);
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
