import type { ContentSource } from '../content-types';
import { drawFresh } from '../draw';
import type { MatchOptions } from '../types';
import type { ModeDefinition } from './definition';
import { byDifficulty, COUNT_OPTIONS, drawImpostors, GUESS_OPTIONS, partnersNote, seat, TABLE_OPTIONS, VOTE_OPTIONS, ELIMINATION_WIN, ELIMINATION_SCORE } from './shared';

const pool = (s: ContentSource, o: MatchOptions) => byDifficulty(s.drawings, o);

export const desenho: ModeDefinition = {
  id: 'desenho',
  name: 'Desenho Coletivo',
  tagline: 'Um desenho, muitas mãos, um perdido.',
  paper: 'branco',
  min: 3,
  max: 24,
  minutes: [6, 15],
  steps: [
    'Todos recebem o mesmo tema. O impostor não sabe o que está sendo desenhado.',
    'O celular roda, e cada um acrescenta um pedaço ao mesmo desenho. Não dá para apagar o dos outros.',
    'Olhem o resultado, discutam quem rabiscou sem saber e votem.',
  ],
  win: `${ELIMINATION_WIN} Pegos todos, os impostores ainda vencem se acertarem o tema no palpite final.`,
  score: ELIMINATION_SCORE,
  options: [...COUNT_OPTIONS, 'impostorsKnow', ...VOTE_OPTIONS, 'drawClue', 'laps', 'strokeLimit', 'turnTimer', 'difficulty', 'timer', 'shuffleOrder', 'impostorStarts', 'inkColors', ...GUESS_OPTIONS, ...TABLE_OPTIONS],
  quick: ['impostors', 'strokeLimit', 'laps', 'format', 'voting'],
  defaults: { laps: 2, strokeLimit: 3, turnTimer: 20, finalGuess: true },
  forced: { guided: true },
  roles: ['comum', 'impostor'],
  content: 'desenhos',
  modifiers: ['tresSegundos', 'interrogatorio', 'ordemMaluca'],
  ballot: 'eliminacao',
  play: () => 'desenho',
  turn: { title: 'desenha', help: 'Acrescente um pedaço ao desenho.' },
  check: (s, o) => (pool(s, o).length ? null : 'Nenhum tema nessa dificuldade.'),
  deal(ctx) {
    const d = drawFresh(ctx.rng, pool(ctx.source, ctx.options), ctx.recent);
    const impostors = drawImpostors(ctx);
    return {
      content: { id: d.id, kind: 'desenhos', label: 'O tema era', truth: d.text, alt: '', category: 'Desenho', categoryId: 'desenhos' },
      special: impostors,
      seats: ctx.players.map((p) => {
        if (!impostors.includes(p.id)) return seat(p, 'comum', d.text, { kicker: 'Desenhem', main: d.text, note: 'Acrescente só um pedaço. Não resolva o desenho sozinho.' });
        const note = partnersNote(ctx, p.id, impostors, 'Olhe o desenho e acrescente algo que combine.');
        return seat(p, 'impostor', '', ctx.options.drawClue
          ? { role: 'Você é o impostor', kicker: 'Sua pista', main: d.clue, note }
          : { role: 'Você é o impostor', kicker: '', main: '', note });
      }),
    };
  },
};
