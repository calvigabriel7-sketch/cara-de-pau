import { drawFresh } from '../draw';
import { pick } from '../rng';
import type { Id } from '../types';
import type { Deal, DealContext, ModeDefinition } from './definition';
import { COUNT_OPTIONS, drawImpostors, ELIMINATION_SCORE, ELIMINATION_WIN, seat, TABLE_OPTIONS, VOTE_OPTIONS } from './shared';

/** Uma pergunta para o grupo e outra, de mesmo formato, para os impostores. */
function ask(ctx: DealContext, impostors: readonly Id[]): Pick<Deal, 'seats' | 'content'> {
  const q = drawFresh(ctx.rng, ctx.source.questions.filter((x) => ctx.options.questionKinds.includes(x.kind)), ctx.recent);
  const name = pick(ctx.rng, ctx.players).name;
  const main = q.main.replaceAll('{jogador}', name);
  const alt = q.alt.replaceAll('{jogador}', name);
  return {
    content: { id: q.id, kind: 'perguntas', label: 'A pergunta da maioria era', truth: main, alt, category: 'Perguntas', categoryId: 'perguntas', answerKind: q.kind },
    seats: ctx.players.map((p) => {
      const odd = impostors.includes(p.id);
      const item = odd ? alt : main;
      return seat(p, odd ? 'impostor' : 'comum', item, { kicker: 'Sua pergunta', main: item, note: 'Responda de verdade. Depois você explica.' });
    }),
  };
}

export const pergunta: ModeDefinition = {
  id: 'pergunta',
  name: 'Pergunta Diferente',
  tagline: 'Sua resposta faz sentido para qual pergunta?',
  paper: 'verde',
  min: 3,
  max: 24,
  minutes: [6, 12],
  steps: [
    'Cada um vê uma pergunta em segredo e registra a resposta. Alguém recebeu outra pergunta, e não é avisado.',
    'A pergunta da maioria aparece na tela, junto com as respostas de todos.',
    'Cada um explica a sua. Votem em quem respondeu outra coisa.',
  ],
  win: `${ELIMINATION_WIN} A cada rodada, todos recebem uma pergunta nova.`,
  score: ELIMINATION_SCORE,
  options: [...COUNT_OPTIONS, ...VOTE_OPTIONS, 'questionKinds', 'answerMode', 'hideQuestion', 'timer', ...TABLE_OPTIONS],
  quick: ['impostors', 'answerMode', 'format', 'voting'],
  defaults: {},
  forced: { finalGuess: false, guided: false },
  roles: ['comum', 'impostor'],
  content: 'perguntas',
  modifiers: [],
  ballot: 'eliminacao',
  play: (o) => (o.answerMode === 'responsavel' ? 'registro' : 'mural'),
  turn: { title: 'explica a resposta', help: 'Convença a roda de que sua resposta faz sentido.' },
  check: (s, o) => (s.questions.some((q) => o.questionKinds.includes(q.kind)) ? null : 'Nenhuma pergunta disponível.'),
  deal(ctx) {
    const impostors = drawImpostors(ctx);
    return { ...ask(ctx, impostors), special: impostors };
  },
  renew: ask,
};
