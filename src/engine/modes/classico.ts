import type { ContentSource, WordEntry } from '../content-types';
import { drawFresh } from '../draw';
import type { MatchOptions } from '../types';
import type { ModeDefinition } from './definition';
import { COUNT_OPTIONS, drawImpostors, ELIMINATION_SCORE, ELIMINATION_WIN, FLOW_OPTIONS, GUESS_OPTIONS, NO_WORDS, partnersNote, seat, TABLE_OPTIONS, VOTE_OPTIONS, wordContent, wordPlay, wordPool } from './shared';

/** Texto da pista no nível pedido, ou `null` quando a palavra não tem essa pista. */
export function clueFor(w: WordEntry, level: MatchOptions['clueLevel']): string | null {
  if (level === 'nenhuma') return '';
  if (level === 'categoria') return w.category;
  return w.clues[level] ?? null;
}

/** Uma pista por impostor: a do nível pedido primeiro, depois as outras da mesma palavra. */
export function cluesFor(w: WordEntry, o: Pick<MatchOptions, 'clueLevel' | 'clueSpread'>, count: number): string[] {
  const main = clueFor(w, o.clueLevel) ?? '';
  if (o.clueSpread === 'igual' || o.clueLevel === 'nenhuma' || o.clueLevel === 'categoria') return Array.from({ length: count }, () => main);
  const all = [...new Set([main, w.clues.media, w.clues.vaga, w.clues.especifica].filter((c): c is string => !!c))];
  return Array.from({ length: count }, (_, i) => all[i % all.length]!);
}

const pool = (s: ContentSource, o: MatchOptions) => wordPool(s, o).filter((w) => clueFor(w, o.clueLevel) !== null);

export const classico: ModeDefinition = {
  id: 'classico',
  name: 'Impostor Clássico',
  tagline: 'Todo mundo sabe a palavra. Menos um.',
  paper: 'amarelo',
  min: 3,
  max: 24,
  minutes: [5, 15],
  steps: [
    'Cada um vê em segredo a palavra da roda. O impostor só descobre que é o impostor.',
    'Um por vez, todos dizem uma dica. Clara demais entrega a palavra; vaga demais levanta suspeita.',
    'Discutam e votem em quem está blefando.',
  ],
  win: `${ELIMINATION_WIN} Se a roda pegar todos, eles ainda podem virar o jogo no palpite final, se estiver ligado.`,
  score: ELIMINATION_SCORE,
  options: [...COUNT_OPTIONS, 'impostorsKnow', ...VOTE_OPTIONS, 'difficulty', 'clueLevel', 'clueSpread', 'tellCategory', ...FLOW_OPTIONS, ...GUESS_OPTIONS, ...TABLE_OPTIONS],
  quick: ['impostors', 'difficulty', 'timer', 'format', 'voting'],
  defaults: { clueLevel: 'nenhuma' },
  roles: ['comum', 'impostor'],
  content: 'palavras',
  modifiers: ['palavraUnica', 'tresSegundos', 'semRepeticao', 'mimicaRelampago', 'emoji', 'interrogatorio', 'ordemMaluca', 'dicaProibida', 'acusacaoFinal'],
  ballot: 'eliminacao',
  play: wordPlay,
  turn: { title: 'dá uma dica', many: (n) => `dá ${n} dicas`, help: 'Uma dica sobre a palavra, sem dizer a palavra.' },
  check: (s, o) => (pool(s, o).length ? null : NO_WORDS),
  deal(ctx) {
    const o = ctx.options;
    const w = drawFresh(ctx.rng, pool(ctx.source, o), ctx.recent);
    const impostors = drawImpostors(ctx);
    const clues = cluesFor(w, o, impostors.length);
    const about = o.tellCategory && o.clueLevel !== 'categoria' ? `A palavra é de ${w.category}. ` : '';
    return {
      content: wordContent(ctx, w),
      special: impostors,
      seats: ctx.players.map((p) => {
        const i = impostors.indexOf(p.id);
        if (i < 0) return seat(p, 'comum', w.word, { kicker: 'A palavra é', main: w.word, note: clues[0] ? 'O impostor tem uma pista. Não facilite.' : 'Dê uma dica que só quem sabe a palavra entenda.' });
        const clue = clues[i]!;
        return seat(p, 'impostor', '', {
          role: 'Você é o impostor',
          kicker: clue ? 'Sua pista' : '',
          main: clue,
          note: partnersNote(ctx, p.id, impostors, `${about}${clue ? 'A palavra tem a ver com isso. Não diga a pista em voz alta.' : 'Escute as dicas, improvise a sua e descubra a palavra.'}`),
        });
      }),
    };
  },
};
