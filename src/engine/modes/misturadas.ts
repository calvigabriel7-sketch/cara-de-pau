import { drawSpecial, maxImpostors } from '../draw';
import type { MatchOptions } from '../types';
import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { BLIND } from './invisivel';
import { drawPair, NO_PAIRS, pairPool, seat, ELIMINATION_WIN } from './shared';

/** Ajusta a dupla de quantidades para caber no grupo, preservando ao menos um papel especial. */
export function mixedCounts(players: number, o: Pick<MatchOptions, 'infiltrators' | 'bluffers'>): { infiltrators: number; bluffers: number } {
  const max = maxImpostors(players);
  const infiltrators = Math.min(o.infiltrators, max);
  const bluffers = Math.min(o.bluffers, max - infiltrators);
  return infiltrators + bluffers === 0 ? { infiltrators: 1, bluffers: 0 } : { infiltrators, bluffers };
}

export const misturadas: ModeDefinition = {
  ...classico,
  id: 'misturadas',
  name: 'Identidades Misturadas',
  tagline: 'Um acha que sabe. Outro sabe que não.',
  paper: 'rosa',
  min: 5,
  minutes: [8, 20],
  steps: [
    'A maioria recebe a mesma palavra. O infiltrado recebe outra, parecida, sem ser avisado.',
    'O blefador não recebe palavra nenhuma, e sabe disso.',
    'Deem dicas, comparem histórias e tirem os dois da roda.',
  ],
  win: `Infiltrados e blefadores jogam do mesmo lado, sem saber uns dos outros. ${ELIMINATION_WIN}`,
  options: ['infiltrators', 'bluffers', 'pairDistance', ...classico.options.filter((k) => !['impostors', 'randomCount', 'secretCount', 'impostorsKnow', 'clueLevel', 'clueSpread', 'tellCategory'].includes(k))],
  quick: ['infiltrators', 'bluffers', 'timer', 'format', 'voting'],
  defaults: { infiltrators: 1, bluffers: 1 },
  roles: ['comum', 'infiltrado', 'blefador'],
  check: (s, o) => (pairPool(s, o).length ? null : NO_PAIRS),
  deal(ctx) {
    const { main, alt, content } = drawPair(ctx, pairPool(ctx.source, ctx.options));
    const { infiltrators, bluffers } = mixedCounts(ctx.players.length, ctx.options);
    const special = drawSpecial(ctx.rng, ctx.players.map((p) => p.id), infiltrators + bluffers, ctx.options.balanced, ctx.memory);
    const inf = special.slice(0, infiltrators);
    return {
      content,
      special,
      seats: ctx.players.map((p) => {
        if (inf.includes(p.id)) return seat(p, 'infiltrado', alt, { ...BLIND, main: alt });
        if (special.includes(p.id))
          return seat(p, 'blefador', '', { role: 'Você é o blefador', kicker: '', main: '', note: 'Ficou sem palavra. Improvise como se soubesse de tudo.' });
        return seat(p, 'comum', main, { ...BLIND, main });
      }),
    };
  },
};
