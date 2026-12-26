import { packs } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface EscolhaOptions {
  /** secreta: cada um escolhe no celular. mao: todo mundo levanta a mão junto. */
  vote: 'secreta' | 'mao';
  packs: string[];
  heat: 'leve' | 'medio' | 'tudo';
  rounds: number;
  /** Cada um também aposta no que a maioria vai escolher. */
  predict: boolean;
  showWho: boolean;
}

export const PACKS = [
  { id: 'absurdas', name: 'Absurdas' }, { id: 'dificeis', name: 'Difíceis' }, { id: 'comida', name: 'Comida' }, { id: 'dia', name: 'Dia a dia' },
  { id: 'poderes', name: 'Superpoderes' }, { id: 'nojo', name: 'Nojentas' }, { id: 'amor', name: 'Amor' }, { id: 'adulto', name: 'Picante', adult: true },
];

export const card: GameCard<EscolhaOptions> = {
  id: 'escolha',
  name: 'Escolha Impossível',
  tagline: 'As duas são ruins. Escolha uma.',
  paper: 'verde',
  min: 3,
  max: 24,
  minutes: [10, 25],
  steps: [
    'O app mostra duas opções. Não existe "nenhuma das duas".',
    'Cada um escolhe em segredo no celular, ou todos levantam a mão juntos.',
    'O app mostra como a roda se dividiu. Defendam o indefensável.',
    'Com palpite, você também aposta no que a maioria vai escolher.',
  ],
  win: 'Com palpite, vence quem mais acertar a cabeça da roda. Sem palpite, ninguém vence: só discute.',
  score: '1 ponto por acertar a escolha da maioria. Empate da roda não dá ponto.',
  options: {
    vote: { group: 'votacao', label: 'Como escolher', control: { type: 'choice', choices: [['secreta', 'Em segredo'], ['mao', 'Mão levantada']] } },
    packs: packs('Assuntos'),
    predict: { group: 'pontos', label: 'Palpite da maioria', help: 'Cada um aposta no lado que vai ganhar. Vale ponto.', control: { type: 'toggle' }, when: (o) => o.vote === 'secreta' },
    rounds: { group: 'tempo', label: 'Escolhas', control: { type: 'choice', choices: [[5, '5'], [10, '10'], [15, '15'], [25, '25']] } },
    heat: { group: 'conteudo', label: 'Intensidade', control: { type: 'choice', choices: [['leve', 'Leve'], ['medio', 'Até média'], ['tudo', 'Sem filtro']] } },
    showWho: { group: 'votacao', label: 'Mostrar quem escolheu o quê', control: { type: 'toggle' }, when: (o) => o.vote === 'secreta' },
  },
  quick: ['vote', 'packs', 'predict', 'rounds'],
  defaults: { vote: 'secreta', packs: ['absurdas', 'dificeis', 'comida', 'dia', 'poderes', 'nojo', 'amor', OWN_PACK], heat: 'medio', rounds: 10, predict: true, showWho: true },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'dilema', name: 'Dilemas', placeholder: 'dividir quarto com o Beto / dividir banheiro com a Ana', help: 'Um por linha, com uma barra entre as duas opções.' }],
};
