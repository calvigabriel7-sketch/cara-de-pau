import type { ContentSource, WordEntry } from '../content-types';
import { drawFresh } from '../draw';
import type { MatchOptions } from '../types';
import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { drawImpostors, NO_WORDS, partnersNote, seat, wordContent, wordPool } from './shared';

/** Texto da pista no nível pedido, ou `null` quando a palavra não tem essa pista. */
export function clueFor(w: WordEntry, level: MatchOptions['clueLevel']): string | null {
  if (level === 'nenhuma') return '';
  if (level === 'categoria') return w.category;
  return w.clues[level] ?? null;
}

const pool = (s: ContentSource, o: MatchOptions) => wordPool(s, o).filter((w) => clueFor(w, o.clueLevel) !== null);

export const pista: ModeDefinition = {
  ...classico,
  id: 'pista',
  name: 'Impostor com Pista',
  tagline: 'O impostor ganha uma ajudinha.',
  paper: 'laranja',
  steps: [
    'O grupo recebe a palavra. O impostor recebe só uma pista indireta sobre ela.',
    'Um por vez, todos dizem uma dica. Com a pista, o blefe fica bem mais convincente.',
    'Discutam e votem em quem parece saber menos do que diz.',
  ],
  options: ['clueLevel', ...classico.options],
  defaults: { clueLevel: 'media' },
  check: (s, o) => (pool(s, o).length ? null : NO_WORDS),
  deal(ctx) {
    const w = drawFresh(ctx.rng, pool(ctx.source, ctx.options), ctx.recent);
    const impostors = drawImpostors(ctx);
    const clue = clueFor(w, ctx.options.clueLevel);
    return {
      content: wordContent(ctx, w),
      special: impostors,
      seats: ctx.players.map((p) =>
        impostors.includes(p.id)
          ? seat(p, 'impostor', '', {
              role: 'Você é o impostor',
              kicker: clue ? 'Sua pista' : '',
              main: clue ?? '',
              note: partnersNote(ctx, p.id, impostors, clue ? 'A palavra tem a ver com isso. Não diga a pista em voz alta.' : 'Desta vez, sem pista nenhuma.'),
            })
          : seat(p, 'comum', w.word, { kicker: 'A palavra é', main: w.word, note: 'O impostor tem uma pista. Não facilite.' }),
      ),
    };
  },
};
