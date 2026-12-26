import { packs } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface ProibidaOptions {
  /** cacada: você sabe a palavra de outra pessoa e tenta fazê-la falar. propria: cada um foge da sua. */
  style: 'cacada' | 'propria';
  packs: string[];
  /** facil: palavras que escapam toda hora. */
  difficulty: 'misturado' | 'facil' | 'medio' | 'dificil';
  /** Segundos de partida; 0 = até sobrar um. */
  time: number;
  /** Palavras por pessoa ao mesmo tempo. */
  words: number;
  lives: number;
  /** Desligado, ninguém sai: é só contar pegadas até o tempo acabar. */
  elimination: boolean;
}

export const PACKS = [
  { id: 'conversa', name: 'Conversa' }, { id: 'girias', name: 'Gírias' }, { id: 'comida', name: 'Comida e bebida' }, { id: 'casa', name: 'Casa e objetos' },
  { id: 'gente', name: 'Gente' }, { id: 'role', name: 'Rolê e viagem' }, { id: 'trabalho', name: 'Trabalho e estudo' },
];

export const card: GameCard<ProibidaOptions> = {
  id: 'proibida',
  name: 'Palavra Proibida',
  tagline: 'Converse à vontade. Só não diga aquela.',
  paper: 'laranja',
  min: 3,
  max: 24,
  minutes: [10, 60],
  steps: [
    'Cada um recebe em segredo o nome de alguém e a palavra que essa pessoa não pode dizer.',
    'Guardem o celular e vivam a festa. Puxe assunto e faça a pessoa falar.',
    'Ela falou? Grite "Peguei!" e registre no app.',
    'Quem perde todas as vidas sai, e quem pegou herda a presa seguinte.',
  ],
  win: 'Vence quem sobrar por último. Se o tempo acabar antes, vence quem tiver mais pontos.',
  score: '2 pontos por pegada e 1 por vida que sobrar no fim.',
  options: {
    style: { group: 'especiais', label: 'Quem sabe a palavra', help: 'Caçada: você conhece a de outra pessoa. Só a sua: cada um conhece a própria e foge dela.', control: { type: 'choice', choices: [['cacada', 'Caçada'], ['propria', 'Só a sua']] } },
    time: { group: 'tempo', label: 'Duração', control: { type: 'duration', presets: [0, 300, 600, 1200, 1800], max: 7200 } },
    difficulty: { group: 'conteudo', label: 'Palavras', control: { type: 'choice', choices: [['misturado', 'Misturadas'], ['facil', 'Escapam fácil'], ['medio', 'Médias'], ['dificil', 'Raras']] } },
    packs: packs(),
    lives: { group: 'eliminacao', label: 'Vidas', control: { type: 'stepper', min: 1, max: 5 }, when: (o) => o.elimination },
    words: { group: 'conteudo', label: 'Palavras por pessoa', control: { type: 'stepper', min: 1, max: 3 } },
    elimination: { group: 'eliminacao', label: 'Quem perde sai', help: 'Desligado, ninguém sai: vale quem pegar mais até o tempo acabar.', control: { type: 'toggle' }, when: (o) => o.time > 0 },
  },
  quick: ['style', 'time', 'lives', 'difficulty'],
  defaults: { style: 'cacada', packs: PACKS.map((p) => p.id).concat(OWN_PACK), difficulty: 'misturado', time: 1200, words: 1, lives: 2, elimination: true },
  presets: [
    { id: 'casual', name: 'Casual', patch: {} },
    { id: 'rapido', name: 'Rápido', patch: { time: 300, lives: 1, difficulty: 'facil', words: 1 } },
    { id: 'competitivo', name: 'Competitivo', patch: { time: 1800, lives: 3, difficulty: 'medio', words: 1 } },
    { id: 'caos', name: 'Caos total', patch: { time: 600, lives: 3, difficulty: 'facil', words: 3 } },
  ],
  packs: PACKS,
  custom: [{ id: 'palavra', name: 'Palavras', placeholder: 'caraca', help: 'Uma por linha. Melhor se for algo que a turma diz sem pensar.' }],
};
