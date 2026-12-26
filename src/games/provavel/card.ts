import { packs } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface ProvavelOptions {
  /** dedo: todo mundo aponta junto. secreta: o celular passa. */
  vote: 'dedo' | 'secreta';
  packs: string[];
  heat: 'leve' | 'medio' | 'tudo';
  rounds: number;
  /** Situações que citam gente da roda. */
  names: boolean;
  ranking: boolean;
}

export const PACKS = [
  { id: 'cotidiano', name: 'Dia a dia' }, { id: 'festa', name: 'Festa' }, { id: 'futuro', name: 'Futuro' }, { id: 'desastre', name: 'Desastres' },
  { id: 'amor', name: 'Amor' }, { id: 'turma', name: 'Sobre a turma' }, { id: 'adulto', name: 'Picante', adult: true },
];

export const card: GameCard<ProvavelOptions> = {
  id: 'provavel',
  name: 'Quem É Mais Provável?',
  tagline: 'Três, dois, um: aponta!',
  paper: 'lilas',
  min: 3,
  max: 24,
  minutes: [10, 25],
  steps: [
    'O app lança uma situação: "Quem é mais provável de perder o próprio casamento?"',
    'Contem até três e apontem todos juntos, ou votem em segredo no celular.',
    'Quem recebeu mais dedos leva a fama. E pode se defender.',
    'No fim, o app mostra a reputação de cada um.',
  ],
  win: 'Não tem vitória, tem fama. Com o ranking ligado, aparece quem mais foi apontado.',
  score: 'Cada situação em que a pessoa foi a mais apontada vale 1 ponto de fama.',
  options: {
    vote: { group: 'votacao', label: 'Como votar', control: { type: 'choice', choices: [['dedo', 'Apontando'], ['secreta', 'Em segredo']] } },
    packs: packs('Assuntos'),
    heat: { group: 'conteudo', label: 'Intensidade', control: { type: 'choice', choices: [['leve', 'Leve'], ['medio', 'Até média'], ['tudo', 'Sem filtro']] } },
    rounds: { group: 'tempo', label: 'Situações', control: { type: 'choice', choices: [[5, '5'], [10, '10'], [15, '15'], [25, '25']] } },
    names: { group: 'conteudo', label: 'Usar nomes da roda', help: 'Algumas situações citam quem está jogando.', control: { type: 'toggle' } },
    ranking: { group: 'pontos', label: 'Mostrar ranking de fama', control: { type: 'toggle' } },
  },
  quick: ['vote', 'packs', 'heat', 'rounds'],
  defaults: { vote: 'dedo', packs: ['cotidiano', 'festa', 'futuro', 'desastre', 'amor', 'turma', OWN_PACK], heat: 'medio', rounds: 10, names: true, ranking: true },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'situacao', name: 'Situações', placeholder: 'esquecer {nome} no posto de gasolina', help: 'Uma por linha, completando "Quem é mais provável de…". Escreva {nome} para citar alguém da roda.' }],
};
