import { drawFresh } from '../draw';
import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { COUNT_OPTIONS, drawImpostors, FLOW_OPTIONS, partnersNote, seat, VOTE_OPTIONS, TABLE_OPTIONS, ELIMINATION_WIN } from './shared';

export const sabedemais: ModeDefinition = {
  ...classico,
  id: 'sabedemais',
  name: 'Sabe Demais',
  tagline: 'Desta vez, quem sabe é o suspeito.',
  paper: 'lilas',
  minutes: [5, 12],
  steps: [
    'A roda inteira recebe só uma pista bem ampla. O impostor recebe a pista e a resposta exata.',
    'Um por vez, todos dizem o que a pista lembra. Quem sabe a resposta precisa fingir dúvida.',
    'Votem em quem foi específico demais.',
  ],
  win: ELIMINATION_WIN,
  options: [...COUNT_OPTIONS, 'impostorsKnow', ...VOTE_OPTIONS, ...FLOW_OPTIONS, ...TABLE_OPTIONS],
  quick: ['impostors', 'timer', 'format', 'voting'],
  defaults: {},
  forced: { finalGuess: false },
  roles: ['comum', 'sabichao'],
  content: 'temas',
  modifiers: ['palavraUnica', 'tresSegundos', 'semRepeticao', 'mimicaRelampago', 'emoji', 'interrogatorio', 'ordemMaluca', 'acusacaoFinal'],
  turn: { title: 'diz o que a pista lembra', many: (n) => `diz ${n} coisas que a pista lembra`, help: 'Fale do que imaginou. Quem sabe a resposta não pode dizê-la.' },
  check: (s) => (s.themes.length ? null : 'Nenhuma pista disponível.'),
  deal(ctx) {
    const t = drawFresh(ctx.rng, ctx.source.themes, ctx.recent);
    const impostors = drawImpostors(ctx);
    return {
      content: { id: t.id, kind: 'temas', label: 'A resposta era', truth: t.word, alt: t.clue, category: 'Pistas', categoryId: 'temas' },
      special: impostors,
      seats: ctx.players.map((p) =>
        impostors.includes(p.id)
          ? seat(p, 'sabichao', t.word, {
              kicker: `Só você sabe a resposta. A pista: ${t.clue}`,
              main: t.word,
              note: partnersNote(ctx, p.id, impostors, 'Finja que só tem a pista. Não diga a resposta.'),
            })
          : seat(p, 'comum', t.clue, { kicker: 'Tudo o que você sabe', main: t.clue, note: 'Alguém aqui sabe a resposta exata.' }),
      ),
    };
  },
};
