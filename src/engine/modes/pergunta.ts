import { drawFresh } from '../draw';
import { pick } from '../rng';
import type { ModeDefinition } from './definition';
import { drawImpostors, seat, TABLE_OPTIONS, VOTE_OPTIONS } from './shared';

export const pergunta: ModeDefinition = {
  id: 'pergunta',
  name: 'Pergunta Diferente',
  tagline: 'Sua resposta faz sentido para qual pergunta?',
  group: 'investigacao',
  paper: 'verde',
  min: 3,
  max: 24,
  minutes: [6, 12],
  steps: [
    'Cada um vê uma pergunta em segredo e registra a resposta. Alguém recebeu outra pergunta, e não é avisado.',
    'A pergunta da maioria aparece na tela, junto com as respostas de todos.',
    'Cada um explica a sua. Votem em quem respondeu outra coisa.',
  ],
  win: 'O grupo vence se o mais votado tiver recebido a pergunta diferente. Senão, vence quem recebeu.',
  score: 'Grupo: 2 pontos, mais 1 para quem votou certo. Impostor: 4 pontos.',
  options: ['impostors', 'secretCount', 'answerMode', 'timer', ...VOTE_OPTIONS, ...TABLE_OPTIONS],
  defaults: {},
  forced: { format: 'unica', finalGuess: false, guided: false },
  roles: ['comum', 'impostor'],
  content: 'perguntas',
  modifiers: [],
  ballot: 'eliminacao',
  play: (o) => (o.answerMode === 'responsavel' ? 'registro' : 'mural'),
  turn: { title: 'explica a resposta', help: 'Convença a roda de que sua resposta faz sentido.' },
  check: (s) => (s.questions.length ? null : 'Nenhuma pergunta disponível.'),
  deal(ctx) {
    const q = drawFresh(ctx.rng, ctx.source.questions, ctx.recent);
    const name = pick(ctx.rng, ctx.players).name;
    const fill = (t: string) => t.replaceAll('{jogador}', name);
    const main = fill(q.main);
    const alt = fill(q.alt);
    const impostors = drawImpostors(ctx);
    return {
      content: { id: q.id, kind: 'perguntas', label: 'A pergunta da maioria era', truth: main, alt, category: 'Perguntas', categoryId: 'perguntas', answerKind: q.kind },
      special: impostors,
      seats: ctx.players.map((p) => {
        const odd = impostors.includes(p.id);
        const item = odd ? alt : main;
        return seat(p, odd ? 'impostor' : 'comum', item, { kicker: 'Sua pergunta', main: item, note: 'Responda de verdade. Depois você explica.' });
      }),
    };
  },
};
