import type { ModeCard } from './definition';

/** A Roleta sorteia um modo novo a cada partida. A mecânica mora em `match.ts`. */
export const roleta: ModeCard = {
  id: 'roleta',
  name: 'Roleta de Modos',
  tagline: 'Gire e jogue o que vier.',
  paper: 'amarelo',
  min: 3,
  max: 24,
  minutes: [5, 20],
  steps: [
    'Escolha quais modos entram na roleta.',
    'A cada partida um modo é sorteado, sem repetir o anterior.',
    'Os pontos vão somando de um modo para o outro.',
  ],
  win: 'Vale a regra de vitória do modo sorteado.',
  score: 'Cada modo pontua do seu jeito, e tudo soma no placar da sessão.',
  options: ['rouletteModes'],
  quick: ['rouletteModes'],
  defaults: {},
};
