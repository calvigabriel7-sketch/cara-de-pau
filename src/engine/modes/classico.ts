import { drawFresh } from '../draw';
import type { ModeDefinition } from './definition';
import { drawImpostors, FLOW_OPTIONS, NO_WORDS, partnersNote, seat, TABLE_OPTIONS, VOTE_OPTIONS, wordContent, wordPlay, wordPool } from './shared';

export const classico: ModeDefinition = {
  id: 'classico',
  name: 'Impostor Clássico',
  tagline: 'Todo mundo sabe a palavra. Menos um.',
  group: 'classicos',
  paper: 'amarelo',
  min: 3,
  max: 24,
  minutes: [5, 15],
  steps: [
    'Cada um vê em segredo a palavra da roda. O impostor só descobre que é o impostor.',
    'Um por vez, todos dizem uma dica. Clara demais entrega a palavra; vaga demais levanta suspeita.',
    'Discutam e votem em quem está blefando.',
  ],
  win: 'O grupo vence quando tira todos os impostores. Os impostores vencem quando empatam em número com o resto da roda, ou se acertarem a palavra no palpite final.',
  score: 'Grupo: 2 pontos, mais 1 para quem votou certo. Impostor: 3 pontos, mais 1 se não foi pego.',
  options: ['impostors', 'secretCount', 'impostorsKnow', 'format', 'difficulty', ...FLOW_OPTIONS, 'finalGuess', 'revealRoles', ...VOTE_OPTIONS, ...TABLE_OPTIONS],
  defaults: {},
  roles: ['comum', 'impostor'],
  content: 'palavras',
  modifiers: ['palavraUnica', 'tresSegundos', 'semRepeticao', 'mimicaRelampago', 'emoji', 'interrogatorio', 'ordemMaluca', 'dicaProibida', 'acusacaoFinal'],
  ballot: 'eliminacao',
  play: wordPlay,
  turn: { title: 'dá uma dica', help: 'Uma dica sobre a palavra, sem dizer a palavra.' },
  check: (s, o) => (wordPool(s, o).length ? null : NO_WORDS),
  deal(ctx) {
    const w = drawFresh(ctx.rng, wordPool(ctx.source, ctx.options), ctx.recent);
    const impostors = drawImpostors(ctx);
    return {
      content: wordContent(ctx, w),
      special: impostors,
      seats: ctx.players.map((p) =>
        impostors.includes(p.id)
          ? seat(p, 'impostor', '', {
              role: 'Você é o impostor',
              kicker: '',
              main: '',
              note: partnersNote(ctx, p.id, impostors, 'Escute as dicas, improvise a sua e descubra a palavra.'),
            })
          : seat(p, 'comum', w.word, { kicker: 'A palavra é', main: w.word, note: 'Dê uma dica que só quem sabe a palavra entenda.' }),
      ),
    };
  },
};
