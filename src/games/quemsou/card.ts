import { difficulty, packs, type Level } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface QuemSouOptions {
  /** testa: contra o relógio, acertando várias. perguntas: uma identidade por pessoa, só sim ou não. */
  style: 'testa' | 'perguntas';
  packs: string[];
  difficulty: Level;
  time: number;
  laps: number;
  /** Quantas dá para pular por vez; 0 = quantas quiser. */
  skips: number;
  /** Perguntas por pessoa; 0 = sem limite. */
  limit: number;
  /** Palpites errados permitidos; 0 = sem limite. */
  tries: number;
  /** Quando a vez passa para o próximo. */
  pass: 'nao' | 'sempre' | 'fim';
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
  minutes: [10, 25],
  steps: [
    'Encoste o celular na testa, com a tela virada para a roda.',
    'A roda vê quem você é. Você, não.',
    'Contra o relógio: a roda dá dicas e você tenta acertar o máximo que der.',
    'Só perguntas: você pergunta, a roda responde sim ou não, até você descobrir.',
  ],
  win: 'Contra o relógio, vence quem acertar mais. Só com perguntas, vence quem descobrir com menos.',
  score: 'Contra o relógio, 1 ponto por acerto. Só com perguntas, quanto menos perguntas, mais pontos.',
  options: {
    style: { group: 'especiais', label: 'Como jogar', control: { type: 'choice', choices: [['testa', 'Contra o relógio'], ['perguntas', 'Só perguntas']] } },
    packs: packs(),
    difficulty: difficulty(),
    time: { group: 'tempo', label: 'Tempo por pessoa', control: { type: 'duration', presets: [30, 60, 90, 120], max: 300 }, when: (o) => o.style === 'testa' },
    laps: { group: 'tempo', label: 'Voltas na roda', control: { type: 'stepper', min: 1, max: 5 }, when: (o) => o.style === 'testa' },
    skips: { group: 'especiais', label: 'Pular identidade', control: { type: 'choice', choices: [[0, 'À vontade'], [1, '1 por vez'], [3, '3 por vez'], [-1, 'Não pode']] }, when: (o) => o.style === 'testa' },
    pass: { group: 'tempo', label: 'A vez passa', control: { type: 'choice', choices: [['nao', 'Quando ouvir um não'], ['sempre', 'A cada pergunta'], ['fim', 'Só quando descobrir']] }, when: (o) => o.style === 'perguntas' },
    limit: { group: 'especiais', label: 'Limite de perguntas', control: { type: 'choice', choices: [[0, 'Sem limite'], [10, '10'], [20, '20'], [30, '30']] }, when: (o) => o.style === 'perguntas' },
    tries: { group: 'especiais', label: 'Palpites errados', control: { type: 'choice', choices: [[0, 'À vontade'], [1, '1'], [3, '3'], [5, '5']] }, when: (o) => o.style === 'perguntas' },
    shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } },
  },
  quick: ['style', 'packs', 'time', 'pass', 'difficulty'],
  defaults: { style: 'testa', packs: ['celebridades', 'personagens', 'animais', 'profissoes', 'objetos', 'memes', 'brasil', OWN_PACK], difficulty: 'misturado', time: 60, laps: 1, skips: 0, limit: 20, tries: 3, pass: 'nao', shuffleOrder: false },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'identidade', name: 'Identidades', placeholder: 'o vizinho do 302', help: 'Uma por linha: gente, bicho, coisa ou personagem que a turma conheça.' }],
};
