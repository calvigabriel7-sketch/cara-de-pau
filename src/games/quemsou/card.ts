import { difficulty, packs, type Level } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface QuemSouOptions {
  /** testa: contra o relógio, acertando várias. perguntas: uma identidade por pessoa, até descobrir. */
  style: 'testa' | 'perguntas';
  /** testa: o celular vai com quem joga. parado: fica num lugar só, e quem joga vira de costas. */
  hold: 'testa' | 'parado';
  /** Inclinar a tela para cima vale acerto; para baixo, próximo. */
  tilt: boolean;
  packs: string[];
  difficulty: Level;
  time: number;
  laps: number;
  /** Quantas dá para pular por vez; 0 = quantas quiser. */
  skips: number;
  /** Tempo para descobrir a única identidade, em segundos; 0 = sem limite. */
  cap: number;
  shuffleOrder: boolean;
}

export const PACKS = [
  { id: 'celebridades', name: 'Celebridades' }, { id: 'personagens', name: 'Personagens' }, { id: 'futebol', name: 'Futebol' }, { id: 'animais', name: 'Animais' },
  { id: 'profissoes', name: 'Profissões' }, { id: 'objetos', name: 'Objetos' }, { id: 'memes', name: 'Memes' }, { id: 'brasil', name: 'Cultura brasileira' }, { id: 'roda', name: 'Gente desta roda' },
];

export const card: GameCard<QuemSouOptions> = {
  id: 'quemsou',
  name: 'Quem Sou Eu?',
  tagline: 'Todo mundo sabe. Menos você.',
  paper: 'amarelo',
  min: 2,
  max: 24,
  minutes: [5, 20],
  steps: [
    'Celular na testa, com a tela para a roda. Todos veem quem você é, menos você.',
    'Contra o relógio: a roda dá dicas. Acertou, incline a tela para cima. Para trocar, para baixo.',
    'Uma por pessoa: pergunte em voz alta até descobrir. A roda só diz sim ou não.',
    'Sem querer passar o celular? Deixem ele parado, e quem joga vira de costas.',
  ],
  win: 'Contra o relógio, vence quem acertar mais. Com uma por pessoa, vence quem descobrir mais rápido.',
  score: 'Contra o relógio, 1 ponto por acerto. Com uma por pessoa, quanto antes descobrir, mais pontos.',
  options: {
    style: { group: 'especiais', label: 'Como jogar', control: { type: 'choice', choices: [['testa', 'Contra o relógio'], ['perguntas', 'Uma por pessoa']] } },
    hold: { group: 'especiais', label: 'Onde fica o celular', help: 'Parado, ninguém passa: quem joga vira de costas e a roda toca na tela.', control: { type: 'choice', choices: [['testa', 'Na testa'], ['parado', 'Parado']] } },
    tilt: { group: 'especiais', label: 'Inclinar para responder', help: 'Tela para cima, acertou. Tela para baixo, próximo.', control: { type: 'toggle' }, when: (o) => o.style === 'testa' && o.hold === 'testa' },
    packs: packs(),
    difficulty: difficulty(),
    time: { group: 'tempo', label: 'Tempo por pessoa', control: { type: 'duration', presets: [30, 60, 90, 120], max: 300 }, when: (o) => o.style === 'testa' },
    laps: { group: 'tempo', label: 'Voltas na roda', control: { type: 'stepper', min: 1, max: 5 }, when: (o) => o.style === 'testa' },
    skips: { group: 'especiais', label: 'Pular identidade', control: { type: 'choice', choices: [[0, 'À vontade'], [1, '1 por vez'], [3, '3 por vez'], [-1, 'Não pode']] }, when: (o) => o.style === 'testa' },
    cap: { group: 'tempo', label: 'Tempo para descobrir', control: { type: 'duration', presets: [0, 60, 120, 180], max: 600 }, when: (o) => o.style === 'perguntas' },
    shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } },
  },
  quick: ['style', 'hold', 'time', 'cap', 'packs', 'difficulty'],
  defaults: { style: 'testa', hold: 'testa', tilt: true, packs: ['celebridades', 'personagens', 'animais', 'profissoes', 'objetos', 'memes', 'brasil', OWN_PACK], difficulty: 'misturado', time: 60, laps: 1, skips: 0, cap: 180, shuffleOrder: false },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'identidade', name: 'Identidades', placeholder: 'o vizinho do 302', help: 'Uma por linha: gente, bicho, coisa ou personagem que a turma conheça.' }],
};
