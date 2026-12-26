import type { ContentSource } from '../content-types';
import { drawFresh } from '../draw';
import type { MatchOptions } from '../types';
import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { byDifficulty, COUNT_OPTIONS, drawImpostors, GUESS_OPTIONS, partnersNote, seat, TABLE_OPTIONS, VOTE_OPTIONS } from './shared';

const pool = (s: ContentSource, o: MatchOptions) => byDifficulty(s.actions, o);

export const mimica: ModeDefinition = {
  ...classico,
  id: 'mimica',
  name: 'Mímica',
  tagline: 'Boca fechada. O corpo entrega.',
  paper: 'laranja',
  minutes: [6, 15],
  steps: [
    'Todos recebem a mesma ação. O impostor não sabe qual é.',
    'Um por vez, cada um faz um gesto curto ligado à ação, em silêncio total.',
    'O impostor copia o clima e torce. No fim, votem.',
  ],
  options: ['mimicVariant', ...COUNT_OPTIONS, 'impostorsKnow', ...VOTE_OPTIONS, 'turnTimer', 'laps', 'difficulty', 'timer', 'shuffleOrder', 'impostorStarts', 'soundAllowed', ...GUESS_OPTIONS, ...TABLE_OPTIONS],
  quick: ['impostors', 'mimicVariant', 'difficulty', 'format', 'voting'],
  defaults: { turnTimer: 15 },
  forced: { guided: true },
  content: 'mimicas',
  modifiers: ['tresSegundos', 'interrogatorio', 'ordemMaluca', 'acusacaoFinal'],
  play: () => 'turnos',
  turn: { title: 'faz a mímica', help: (o) => (o.soundAllowed ? 'Um gesto curto. Barulho vale, palavra não.' : 'Um gesto curto, sem som e sem palavras.') },
  check: (s, o) => (pool(s, o).length ? null : 'Nenhuma ação nessa dificuldade.'),
  deal(ctx) {
    const a = drawFresh(ctx.rng, pool(ctx.source, ctx.options), ctx.recent);
    const impostors = drawImpostors(ctx);
    const variant = ctx.options.mimicVariant;
    const impostorSecret = (id: string) => {
      if (variant === 'diferente') return { kicker: 'Sua ação é', main: a.alt, note: 'Pode ser a ação da maioria. Pode ser que não.' };
      const note = partnersNote(ctx, id, impostors, 'Observe os gestos dos outros e improvise o seu.');
      return variant === 'pista'
        ? { role: 'Você é o impostor', kicker: 'Sua pista', main: a.clue, note }
        : { role: 'Você é o impostor', kicker: '', main: '', note };
    };
    return {
      content: { id: a.id, kind: 'mimicas', label: 'A ação era', truth: a.text, alt: variant === 'diferente' ? a.alt : '', category: 'Mímica', categoryId: 'mimicas' },
      special: impostors,
      seats: ctx.players.map((p) =>
        impostors.includes(p.id)
          ? seat(p, 'impostor', variant === 'diferente' ? a.alt : '', impostorSecret(p.id))
          : seat(p, 'comum', a.text, {
              kicker: 'Sua ação é',
              main: a.text,
              note: variant === 'diferente' ? 'Pode ser a ação da maioria. Pode ser que não.' : 'Mostre sem entregar de bandeja.',
            }),
      ),
    };
  },
};
