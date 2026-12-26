import { difficulty, packs, scoring, type Level } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface DuvidoOptions {
  /** Segundos para cumprir a aposta. */
  time: number;
  lives: number;
  packs: string[];
  difficulty: Level;
  /** Quanto cada aposta precisa subir, no mínimo. */
  step: number;
  /** Menor valor aceito na primeira aposta. */
  first: number;
  /** Maior aposta aceita; 0 = sem limite. */
  cap: number;
  /** Segundos para aumentar ou duvidar; 0 = sem pressa. */
  decide: number;
  shuffleOrder: boolean;
  /** Quem abre a pergunta seguinte. */
  opener: 'perdeu' | 'seguinte' | 'sorteio';
  scoring: boolean;
}

export const PACKS = [
  { id: 'gerais', name: 'Conhecimentos gerais' }, { id: 'engracadas', name: 'Situações engraçadas' }, { id: 'brasil', name: 'Brasil' }, { id: 'rs', name: 'Rio Grande do Sul' },
  { id: 'futebol', name: 'Futebol' }, { id: 'esportes', name: 'Esportes' }, { id: 'carros', name: 'Carros' }, { id: 'automoveis', name: 'Mundo do automóvel' }, { id: 'marcas', name: 'Marcas' },
  { id: 'paises', name: 'Países' }, { id: 'cidades', name: 'Cidades' }, { id: 'geografia', name: 'Geografia' }, { id: 'historia', name: 'História' },
  { id: 'animais', name: 'Animais' }, { id: 'comidas', name: 'Comidas' }, { id: 'bebidas', name: 'Bebidas' }, { id: 'filmes', name: 'Filmes' }, { id: 'series', name: 'Séries' },
  { id: 'musicas', name: 'Músicas' }, { id: 'artistas', name: 'Artistas' }, { id: 'celebridades', name: 'Celebridades' }, { id: 'tecnologia', name: 'Tecnologia' }, { id: 'jogos', name: 'Jogos' },
];

export const card: GameCard<DuvidoOptions> = {
  id: 'duvido',
  name: 'Duvido!',
  tagline: 'Prometeu? Agora prova.',
  paper: 'vermelho',
  min: 2,
  max: 24,
  minutes: [10, 25],
  steps: [
    'O app pergunta: "Quantas marcas de carro você consegue citar em 30 segundos?"',
    'Um por vez, cada um aposta um número maior que o anterior.',
    'Achou exagero? Grite "Duvido!". Quem apostou por último tem que cumprir, em voz alta e contra o relógio.',
    'Cumpriu, quem duvidou perde. Não cumpriu, perde quem prometeu demais.',
  ],
  win: 'Quem perde o desafio perde uma vida; sem vidas, sai do jogo. Vence quem sobrar por último.',
  score: '1 ponto por desafio vencido e 3 para quem sobrar no fim.',
  options: {
    packs: packs(),
    time: { group: 'tempo', label: 'Tempo para cumprir', control: { type: 'duration', presets: [15, 30, 45, 60], max: 300 } },
    lives: { group: 'eliminacao', label: 'Vidas', help: 'Com uma vida só, perdeu, saiu.', control: { type: 'stepper', min: 1, max: 5 } },
    difficulty: difficulty(),
    step: { group: 'especiais', label: 'Aumento mínimo', help: 'Quanto cada aposta precisa subir.', control: { type: 'choice', choices: [[1, '+1'], [2, '+2'], [3, '+3'], [5, '+5']] } },
    first: { group: 'especiais', label: 'Primeira aposta a partir de', control: { type: 'stepper', min: 1, max: 20 } },
    cap: { group: 'especiais', label: 'Aposta máxima', control: { type: 'choice', choices: [[0, 'Sem limite'], [10, '10'], [15, '15'], [20, '20'], [30, '30']] } },
    decide: { group: 'tempo', label: 'Tempo para apostar', help: 'Acabou o tempo, o app duvida pela pessoa.', control: { type: 'duration', presets: [0, 10, 15, 20, 30], max: 120 } },
    shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } },
    opener: { group: 'tempo', label: 'Quem abre a próxima pergunta', control: { type: 'choice', choices: [['perdeu', 'Quem perdeu'], ['seguinte', 'O próximo da roda'], ['sorteio', 'Sorteio']] } },
    scoring: scoring(),
  },
  quick: ['packs', 'time', 'lives', 'difficulty'],
  defaults: { time: 30, lives: 1, packs: PACKS.filter((p) => p.id !== 'rs').map((p) => p.id).concat(OWN_PACK), difficulty: 'misturado', step: 1, first: 1, cap: 0, decide: 0, shuffleOrder: false, opener: 'perdeu', scoring: true },
  presets: [
    { id: 'casual', name: 'Casual', patch: {} },
    { id: 'rapido', name: 'Rápido', patch: { time: 15, lives: 1, decide: 10, step: 2, difficulty: 'facil' } },
    { id: 'competitivo', name: 'Competitivo', patch: { time: 30, lives: 3, decide: 15, shuffleOrder: true, opener: 'seguinte' } },
    { id: 'caos', name: 'Caos total', patch: { time: 15, lives: 2, decide: 10, step: 3, shuffleOrder: true, opener: 'sorteio' } },
  ],
  packs: PACKS,
  custom: [{ id: 'desafio', name: 'Desafios da turma', placeholder: 'apelidos do Beto', help: 'Um por linha. Complete a frase "Até quanto você vai citando…?".' }],
};
