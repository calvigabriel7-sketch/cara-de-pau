import { isHostile } from '../engine/outcome';
import type { Id, Match, RoundLog, Tally } from '../engine/types';
import { newVote } from '../engine/voting';
import type { Migrations } from './storage';

type Data = Record<string, unknown>;

/** Até a 1.0.1 cada votação tirava uma pessoa só: `out` em vez de `outs`, `top` em vez de `tied`. */
interface OldLog { number: number; tally: (Omit<Tally, 'tied'> & { top: string[] }) | null; ballots: Record<Id, string[]>; out: Id | null }

const newLog = ({ number, tally, ballots, out }: OldLog): RoundLog => ({
  number, ballots, outs: out ? [out] : [],
  tally: tally && { counts: tally.counts, decided: tally.decided, tied: tally.tie ? tally.top : [], tie: tally.tie },
});

function upgradeMatch(old: Match): Match {
  const m: Match = { ...old, log: (old.log as unknown as OldLog[]).map(newLog), vote: old.vote && newVote(old.vote) };
  if (m.options.voting === 'verbal') m.options = { ...m.options, voting: 'contagem' };
  // Com vários impostores numa votação só, a regra mudou no meio: a roda vota de novo.
  const voting = m.stage === 'votacao' || m.stage === 'apuracao' || m.stage === 'chance';
  if (voting && m.options.format === 'unica' && m.seats.filter((s) => isHostile(s.role)).length > 1)
    return { ...m, stage: 'discussao', clock: null, vote: null, guess: null, log: [], seats: m.seats.map((s) => ({ ...s, alive: true })) };
  return m;
}

export const MATCH_MIGRATIONS: Migrations = {
  2: (old) => ({ ...old, match: old.match ? upgradeMatch(old.match as Match) : null }),
};

export const SETTINGS_MIGRATIONS: Migrations = {
  // "Verbal" era a votação em voz alta. Agora ela soma os votos na tela.
  2: (old) => {
    const shared = (old.shared ?? {}) as Data;
    return shared.voting === 'verbal' ? { ...old, shared: { ...shared, voting: 'contagem' } } : old;
  },
};
