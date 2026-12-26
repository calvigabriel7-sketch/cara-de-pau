import { packs } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface VerdadeOptions {
  packs: string[];
  /** escolhe: a pessoa decide; sorteio: o app decide. */
  pick: 'escolhe' | 'sorteio' | 'verdade' | 'desafio';
  shuffleOrder: boolean;
  rounds: number;
  /** Segundos para cumprir um desafio; 0 = sem relógio. */
  timer: number;
  /** Quem cumpre ganha ponto. */
  scoring: boolean;
}

export const PACKS = [{ id: 'leve', name: 'Leve' }, { id: 'engracado', name: 'Engraçado' }, { id: 'ousado', name: 'Ousado' }, { id: 'adulto', name: 'Picante', adult: true }];

export const card: GameCard<VerdadeOptions> = {
  id: 'verdade',
  name: 'Verdade ou Desafio',
  tagline: 'Responder dói menos? Depende.',
  paper: 'laranja',
  min: 2,
  max: 24,
  minutes: [10, 40],
  steps: [
    'A garrafa escolhe quem é a vez.',
    'A pessoa pede verdade ou desafio, e o app sorteia.',
    'Responda sem mentir, ou cumpra na frente de todo mundo.',
    'Não gostou? Pule, sem castigo. E o que envolve outra pessoa só vale se ela topar.',
  ],
  win: 'Ninguém perde. Se quiserem disputa, liguem os pontos: vence quem cumprir mais.',
  score: 'Com pontos ligados, 1 por verdade respondida e 2 por desafio cumprido. Pular não tira nada.',
  options: {
    packs: packs('Nível'),
    pick: { group: 'especiais', label: 'Quem decide', control: { type: 'choice', choices: [['escolhe', 'A pessoa'], ['sorteio', 'O app sorteia'], ['verdade', 'Só verdades'], ['desafio', 'Só desafios']] } },
    shuffleOrder: { group: 'tempo', label: 'Garrafa sorteia a vez', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } },
    rounds: { group: 'tempo', label: 'Voltas na roda', control: { type: 'choice', choices: [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [0, 'Até parar']] } },
    timer: { group: 'tempo', label: 'Relógio no desafio', control: { type: 'duration', presets: [0, 30, 60, 120], max: 300 }, when: (o) => o.pick !== 'verdade' },
    scoring: { group: 'pontos', label: 'Contar pontos', control: { type: 'toggle' } },
  },
  quick: ['packs', 'pick', 'rounds'],
  defaults: { packs: ['leve', 'engracado', OWN_PACK], pick: 'escolhe', shuffleOrder: true, rounds: 3, timer: 0, scoring: false },
  presets: [],
  packs: PACKS,
  custom: [
    { id: 'verdade', name: 'Verdades', placeholder: 'Qual foi a pior ideia que {outro} já teve?', help: 'Uma por linha. Escreva {outro} para o app trocar pelo nome de alguém da roda.' },
    { id: 'desafio', name: 'Desafios', placeholder: 'Imite {outro} pedindo comida.', help: 'Um por linha. Escreva {outro} para o app trocar pelo nome de alguém. Nada perigoso nem humilhante.' },
  ],
};
