import type { Id, Tally, Vote } from './types';

export const newVote = (voters: Id[], candidates: Id[], declarations: string[] = [], revote = 0): Vote => ({
  voters, candidates, declarations, ballots: {}, revote,
});

export const nextVoter = (v: Vote): Id | null => v.voters.find((id) => !(id in v.ballots)) ?? null;

export const allowedTargets = (v: Vote, voter: Id, selfVote: boolean): string[] => [
  ...v.candidates.filter((c) => selfVote || c !== voter),
  ...v.declarations,
];

/** Registra um voto. Lança erro em voto duplicado, de quem não vota ou em alvo inválido. */
export function castBallot(v: Vote, voter: Id, targets: string[], opts: { selfVote: boolean; multi: boolean }): Vote {
  if (!v.voters.includes(voter)) throw new Error('Quem não está na rodada não vota');
  if (voter in v.ballots) throw new Error('Voto duplicado');
  const unique = [...new Set(targets)];
  if (unique.length === 0) throw new Error('Voto vazio');
  if (unique.length > 1 && (!opts.multi || unique.some((t) => t.startsWith('#')))) throw new Error('Só um alvo por voto');
  const ok = allowedTargets(v, voter, opts.selfVote);
  if (unique.some((t) => !ok.includes(t))) throw new Error('Alvo inválido');
  return { ...v, ballots: { ...v.ballots, [voter]: unique } };
}

/**
 * Conta os votos. Com acusação múltipla, o grupo acusa todos os citados por mais da
 * metade dos eleitores; sem maioria, vale quem tiver mais votos.
 */
export function countVotes(v: Vote, multi = false): Tally {
  const counts: Record<string, number> = {};
  for (const t of [...v.candidates, ...v.declarations]) counts[t] = 0;
  for (const targets of Object.values(v.ballots)) for (const t of targets) counts[t] = (counts[t] ?? 0) + 1;
  const max = Math.max(0, ...Object.values(counts));
  const top = max === 0 ? [] : Object.keys(counts).filter((k) => counts[k] === max);
  if (multi) {
    const majority = v.candidates.filter((c) => counts[c]! > v.voters.length / 2);
    const declared = v.declarations.find((d) => counts[d]! > v.voters.length / 2);
    if (declared) return { counts, top, decided: [declared], tie: false };
    if (majority.length) return { counts, top, decided: majority, tie: false };
  }
  const tie = top.length !== 1;
  return { counts, top, decided: tie ? [] : top, tie };
}
