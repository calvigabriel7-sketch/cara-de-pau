import { packs } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface EuNuncaOptions {
  /** livre: só conversa. dedos: cada um baixa um. pontos: quem já fez marca. */
  style: 'livre' | 'dedos' | 'pontos';
  packs: string[];
  /** Até onde a frase pode ir. */
  heat: 'leve' | 'medio' | 'tudo';
  rounds: number;
  fingers: number;
}

export const PACKS = [
  { id: 'amigos', name: 'Amigos' }, { id: 'viagens', name: 'Viagens' }, { id: 'festas', name: 'Festas' }, { id: 'relacionamentos', name: 'Relacionamentos' },
  { id: 'faculdade', name: 'Escola e faculdade' }, { id: 'engracadas', name: 'Situações engraçadas' }, { id: 'pessoais', name: 'Experiências pessoais' }, { id: 'adulto', name: 'Picante', adult: true },
];

export const card: GameCard<EuNuncaOptions> = {
  id: 'eununca',
  name: 'Eu Nunca',
  tagline: 'A verdade aparece, dedo por dedo.',
  paper: 'rosa',
  min: 2,
  max: 24,
  minutes: [10, 30],
  steps: [
    'O app mostra uma frase: "Eu nunca dormi em uma festa".',
    'Quem já fez se entrega. A roda pode pedir a história.',
    'Com dedos, quem já fez baixa um. Quem ficar sem dedos sai da disputa.',
    'Não quer essa? Pulem. Ninguém é obrigado a responder nem a beber.',
  ],
  win: 'No modo livre ninguém perde. Com dedos, vence quem sobrar com mais. Com pontos, a roda descobre quem é o mais vivido.',
  score: 'Com pontos, cada "eu já" vale 1 para a pessoa.',
  options: {
    style: { group: 'especiais', label: 'Como jogar', control: { type: 'choice', choices: [['livre', 'Só conversa'], ['dedos', 'Com dedos'], ['pontos', 'Contar quem já fez']] } },
    packs: packs('Assuntos'),
    heat: { group: 'conteudo', label: 'Intensidade', control: { type: 'choice', choices: [['leve', 'Leve'], ['medio', 'Até média'], ['tudo', 'Sem filtro']] } },
    rounds: { group: 'tempo', label: 'Frases', control: { type: 'choice', choices: [[10, '10'], [20, '20'], [30, '30'], [50, '50']] }, when: (o) => o.style !== 'dedos' },
    fingers: { group: 'eliminacao', label: 'Dedos para começar', control: { type: 'choice', choices: [[3, '3'], [5, '5'], [10, '10']] }, when: (o) => o.style === 'dedos' },
  },
  quick: ['style', 'packs', 'heat', 'rounds', 'fingers'],
  defaults: { style: 'dedos', packs: ['amigos', 'viagens', 'festas', 'faculdade', 'engracadas', 'pessoais', 'relacionamentos', OWN_PACK], heat: 'medio', rounds: 20, fingers: 5 },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'frase', name: 'Frases', placeholder: 'dormi na casa do Beto sem avisar', help: 'Uma por linha, sem o "Eu nunca" na frente.' }],
};
