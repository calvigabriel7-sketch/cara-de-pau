import type { Id, Tally, Vote } from './types';

export const newVote = (v: Pick<Vote, 'voters' | 'candidates'> & Partial<Vote>): Vote => ({
  declarations: [], ballots: {}, counts: {}, revote: 0, slots: 1, limit: 1, kept: [], ...v,
});

export const nextVoter = (v: Vote): Id | null => v.voters.find((id) => !(id in v.ballots)) ?? null;

export const allowedTargets = (v: Vote, voter: Id, selfVote: boolean): string[] => [
  ...v.candidates.filter((c) => selfVote || c !== voter),
  ...v.declarations,
];

const isDeclaration = (t: string) => t.startsWith('#');

/** Registra um voto secreto. Lança erro em voto duplicado, de quem não vota ou em alvo inválido. */
export function castBallot(v: Vote, voter: Id, targets: string[], selfVote: boolean): Vote {
  if (!v.voters.includes(voter)) throw new Error('Quem não está na rodada não vota');
  if (voter in v.ballots) throw new Error('Voto duplicado');
  const unique = [...new Set(targets)];
  if (unique.length === 0) throw new Error('Voto vazio');
  if (unique.length > 1 && unique.some(isDeclaration)) throw new Error('Declaração não se mistura com nomes');
  if (unique.length > v.limit) throw new Error(v.limit === 1 ? 'Só um alvo por voto' : `No máximo ${v.limit} por voto`);
  const ok = allowedTargets(v, voter, selfVote);
  if (unique.some((t) => !ok.includes(t))) throw new Error('Alvo inválido');
  return { ...v, ballots: { ...v.ballots, [voter]: unique } };
}

/** Quantos votos alguém pode receber: um por eleitor, menos o próprio quando não vale. */
export const voteCap = (v: Vote, target: string, selfVote: boolean) =>
  v.voters.length - (!selfVote && v.voters.includes(target) ? 1 : 0);

export const votesCast = (v: Vote) => Object.values(v.counts).reduce((s, n) => s + n, 0);

/** Soma ou tira um voto dito em voz alta. Nunca passa do que a roda tem para dar. */
export function countOne(v: Vote, target: string, delta: 1 | -1, selfVote: boolean): Vote {
  if (![...v.candidates, ...v.declarations].includes(target)) throw new Error('Alvo inválido');
  const n = (v.counts[target] ?? 0) + delta;
  if (n < 0 || n > voteCap(v, target, selfVote)) return v;
  if (delta > 0 && votesCast(v) >= v.voters.length * v.limit) return v;
  return { ...v, counts: { ...v.counts, [target]: n } };
}

export function ballotCounts(v: Vote): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const t of [...v.candidates, ...v.declarations]) counts[t] = 0;
  for (const targets of Object.values(v.ballots)) for (const t of targets) counts[t] = (counts[t] ?? 0) + 1;
  return counts;
}

/**
 * Os `slots` mais votados saem. Empate na última vaga deixa certos os que ficaram acima
 * dela e devolve em `tied` só quem disputa o que sobrou. Quem não recebeu voto nunca sai.
 */
export function decideTop(v: Vote, counts: Record<string, number>): Tally {
  const ranked = v.candidates.filter((c) => (counts[c] ?? 0) > 0).sort((a, b) => counts[b]! - counts[a]!);
  if (ranked.length === 0) return { counts, decided: v.kept, tied: [], tie: true };
  if (ranked.length <= v.slots) return { counts, decided: [...v.kept, ...ranked], tied: [], tie: false };
  const cut = counts[ranked[v.slots - 1]!]!;
  const above = ranked.filter((c) => counts[c]! > cut);
  const at = ranked.filter((c) => counts[c] === cut);
  if (above.length + at.length === v.slots) return { counts, decided: [...v.kept, ...above, ...at], tied: [], tie: false };
  return { counts, decided: [...v.kept, ...above], tied: at, tie: true };
}

/**
 * Votação do Misterioso, em que ninguém sabe quantos são. Podendo acusar vários, caem todos
 * os citados por mais da metade; sem maioria, os mais votados, mesmo empatados entre si.
 */
export function decideScenario(v: Vote, counts: Record<string, number>): Tally {
  const all = [...v.candidates, ...v.declarations];
  const n = (t: string) => counts[t] ?? 0;
  const half = v.voters.length / 2;
  const declared = v.declarations.find((d) => n(d) > half);
  if (declared) return { counts, decided: [declared], tied: [], tie: false };
  if (v.limit > 1) {
    const majority = v.candidates.filter((c) => n(c) > half);
    if (majority.length) return { counts, decided: majority, tied: [], tie: false };
  }
  const max = Math.max(0, ...all.map(n));
  const top = max === 0 ? [] : all.filter((t) => n(t) === max);
  // Um voto para cada lado não é acusação: aí a roda vota de novo.
  if (v.limit > 1 && max > 1 && !top.some(isDeclaration)) return { counts, decided: top, tied: [], tie: false };
  return top.length === 1 ? { counts, decided: top, tied: [], tie: false } : { counts, decided: [], tied: top, tie: true };
}
