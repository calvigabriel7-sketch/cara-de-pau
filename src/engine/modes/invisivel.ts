import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { drawImpostors, drawPair, NO_PAIRS, pairPool, seat } from './shared';

/** Texto idêntico para todos: ninguém pode descobrir o próprio lado pela tela. */
export const BLIND = { kicker: 'Sua palavra é', note: 'Pode ser a palavra da maioria. Pode ser que não.' };

export const invisivel: ModeDefinition = {
  ...classico,
  id: 'invisivel',
  name: 'Impostor Invisível',
  tagline: 'Pode ser você. E você nem sabe.',
  paper: 'azul',
  steps: [
    'Todos recebem uma palavra, mas alguém recebeu uma parecida e diferente. Ninguém é avisado.',
    'Pelas dicas dos outros, descubra se você está na maioria ou se o impostor é você.',
    'Desconfiou de si mesmo? Disfarce. Depois, votem.',
  ],
  options: ['awareImpostor', 'pairDistance', ...classico.options.filter((k) => !['impostorsKnow', 'clueLevel', 'clueSpread', 'tellCategory'].includes(k))],
  quick: ['impostors', 'pairDistance', 'timer', 'format', 'voting'],
  defaults: {},
  check: (s, o) => (pairPool(s, o).length ? null : NO_PAIRS),
  deal(ctx) {
    const { main, alt, content } = drawPair(ctx, pairPool(ctx.source, ctx.options));
    const impostors = drawImpostors(ctx);
    const aware = ctx.options.awareImpostor;
    return {
      content,
      special: impostors,
      seats: ctx.players.map((p) => {
        const odd = impostors.includes(p.id);
        const item = odd ? alt : main;
        const note = !aware ? BLIND.note : odd ? 'A palavra do grupo é outra, parecida. Disfarce.' : 'Esta é a palavra do grupo.';
        return seat(p, odd ? 'impostor' : 'comum', item, { kicker: BLIND.kicker, main: item, note });
      }),
    };
  },
};
