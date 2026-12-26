import { classico } from './classico';
import type { ModeDefinition } from './definition';

/** As mesmas regras do Clássico, com a pista ligada de saída. */
export const pista: ModeDefinition = {
  ...classico,
  id: 'pista',
  name: 'Impostor com Pista',
  tagline: 'O impostor ganha uma ajudinha.',
  paper: 'laranja',
  steps: [
    'O grupo recebe a palavra. O impostor recebe só uma pista indireta sobre ela.',
    'Um por vez, todos dizem uma dica. Com a pista, o blefe fica bem mais convincente.',
    'Discutam e votem em quem parece saber menos do que diz.',
  ],
  quick: ['impostors', 'clueLevel', 'difficulty', 'timer', 'format', 'voting'],
  defaults: { clueLevel: 'media' },
};
