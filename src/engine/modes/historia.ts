import { drawFresh } from '../draw';
import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { COUNT_OPTIONS, drawImpostors, seat, TABLE_OPTIONS, VOTE_OPTIONS } from './shared';

export const historia: ModeDefinition = {
  ...classico,
  id: 'historia',
  name: 'História Sabotada',
  tagline: 'Uma frase de cada um. Alguém leu outro enredo.',
  paper: 'verde',
  minutes: [8, 15],
  steps: [
    'Todos recebem a premissa de uma história. A do impostor é parecida, mas tem diferenças.',
    'O primeiro começa e cada um continua com uma frase. Ninguém pode ler a premissa em voz alta.',
    'Quem estava contando outra história? Discutam e votem.',
  ],
  options: ['awareImpostor', ...COUNT_OPTIONS, ...VOTE_OPTIONS, 'genres', 'laps', 'timer', 'turnTimer', 'shuffleOrder', 'impostorStarts', ...TABLE_OPTIONS],
  quick: ['impostors', 'awareImpostor', 'laps', 'format', 'voting'],
  defaults: { awareImpostor: true, laps: 2 },
  forced: { guided: true, finalGuess: false },
  content: 'historias',
  modifiers: ['interrogatorio', 'ordemMaluca', 'acusacaoFinal'],
  play: () => 'turnos',
  turn: { title: 'continua a história', help: 'Uma frase só, emendando na anterior.' },
  check: (s, o) => (s.stories.some((x) => o.genres.includes(x.genre)) ? null : 'Nenhuma história disponível.'),
  deal(ctx) {
    const s = drawFresh(ctx.rng, ctx.source.stories.filter((x) => ctx.options.genres.includes(x.genre)), ctx.recent);
    const impostors = drawImpostors(ctx);
    const aware = ctx.options.awareImpostor;
    return {
      content: { id: s.id, kind: 'historias', label: 'A premissa do grupo era', truth: s.main, alt: s.alt, category: s.genre, categoryId: 'historias' },
      special: impostors,
      seats: ctx.players.map((p) => {
        const odd = impostors.includes(p.id);
        const item = odd ? s.alt : s.main;
        const note = !aware ? 'Pode ser o enredo da maioria. Pode ser que não.' : odd ? 'O enredo do grupo é outro. Adapte-se.' : 'Este é o enredo do grupo.';
        return seat(p, odd ? 'impostor' : 'comum', item, { kicker: 'Sua premissa', main: item, note });
      }),
    };
  },
};
