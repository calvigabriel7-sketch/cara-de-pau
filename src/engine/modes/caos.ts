import type { ModeCard } from './definition';

/** O Caos sorteia um modo-base e regras malucas. A mecânica mora em `match.ts` e `modifiers.ts`. */
export const caos: ModeCard = {
  id: 'caos',
  name: 'Caos',
  tagline: 'As regras mudam. A desconfiança fica.',
  paper: 'laranja',
  min: 3,
  max: 24,
  minutes: [6, 15],
  steps: [
    'O app sorteia um dos modos marcados e uma ou mais regras malucas.',
    'Leiam as regras em voz alta antes de começar: valem para todo mundo.',
    'Jogue o modo sorteado com as regras por cima.',
  ],
  win: 'Vale a regra de vitória do modo sorteado.',
  score: 'Vale a pontuação do modo sorteado.',
  options: ['chaosIntensity', 'chaosBases', 'chaosMods'],
  quick: ['chaosIntensity', 'chaosBases'],
  defaults: {},
};
