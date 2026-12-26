import { drawFresh } from '../draw';
import { shuffle } from '../rng';
import { classico } from './classico';
import type { ModeDefinition } from './definition';
import { byDifficulty, COUNT_OPTIONS, drawImpostors, GUESS_OPTIONS, partnersNote, seat, TABLE_OPTIONS, VOTE_OPTIONS, ELIMINATION_WIN } from './shared';

export const local: ModeDefinition = {
  ...classico,
  id: 'local',
  name: 'Local Secreto',
  tagline: 'Todos estão no mesmo lugar. Um está perdido.',
  paper: 'azul',
  minutes: [8, 15],
  steps: [
    'Todos sabem em que lugar a roda está. O impostor não faz ideia.',
    'O app diz quem pergunta para quem. Pergunte sem entregar o lugar; responda sem parecer perdido.',
    'Tem certeza de quem é? Acuse na hora. Senão, votem no fim.',
  ],
  win: `${ELIMINATION_WIN} Acusar um inocente na hora errada também pode custar a partida. Pegos todos, os impostores ainda vencem se acertarem o lugar no palpite final.`,
  options: [...COUNT_OPTIONS, 'impostorsKnow', ...VOTE_OPTIONS, 'placeRoles', 'difficulty', 'askOrder', 'timer', 'laps', 'turnTimer', 'shuffleOrder', 'impostorStarts', ...GUESS_OPTIONS, ...TABLE_OPTIONS],
  quick: ['impostors', 'placeRoles', 'laps', 'format', 'voting'],
  defaults: { finalGuess: true, accusations: true },
  forced: { guided: true },
  content: 'locais',
  modifiers: ['palavraUnica', 'tresSegundos', 'interrogatorio', 'ordemMaluca', 'acusacaoFinal'],
  play: () => 'turnos',
  turn: { title: 'pergunta', help: 'Uma pergunta por vez, sem dizer o lugar.' },
  check: (s, o) => (byDifficulty(s.places, o).length ? null : 'Nenhum lugar nessa dificuldade.'),
  deal(ctx) {
    const place = drawFresh(ctx.rng, byDifficulty(ctx.source.places, ctx.options), ctx.recent);
    const impostors = drawImpostors(ctx);
    const roles = shuffle(ctx.rng, place.roles);
    let next = 0;
    return {
      content: { id: place.id, kind: 'locais', label: 'O lugar era', truth: place.place, alt: '', category: 'Lugares', categoryId: 'locais' },
      special: impostors,
      seats: ctx.players.map((p) => {
        if (impostors.includes(p.id))
          return seat(p, 'impostor', '', { role: 'Você é o impostor', kicker: '', main: '', note: partnersNote(ctx, p.id, impostors, 'Descubra que lugar é esse sem parecer perdido.') });
        const role = ctx.options.placeRoles ? roles[next++ % roles.length]! : '';
        return seat(p, 'comum', role ? `${place.place} (${role})` : place.place, {
          kicker: 'Vocês estão em',
          main: place.place,
          note: role ? `Sua função aqui: ${role}. Responda como tal.` : 'Pergunte e responda sem entregar o lugar.',
        });
      }),
    };
  },
};
