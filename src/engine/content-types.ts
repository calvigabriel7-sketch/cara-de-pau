import type { AnswerKind, Difficulty } from './types';

export interface WordEntry {
  id: string;
  word: string;
  categoryId: string;
  category: string;
  /** `livre`: palavra do usuário, vale em qualquer dificuldade. */
  difficulty: Difficulty | 'livre';
  /** Palavras do mesmo grupo se parecem; o Misterioso usa isso para dar uma a cada pessoa. */
  group: string;
  alt?: string;
  clues: { vaga?: string; media?: string; especifica?: string };
  adult: boolean;
  /** Palavras genéricas do tema, proibidas pelo modificador Dica Proibida. */
  forbidden: string[];
}

export interface QuestionPair {
  id: string;
  kind: AnswerKind;
  main: string;
  alt: string;
  adult: boolean;
}

export interface PlaceEntry {
  id: string;
  place: string;
  difficulty: Difficulty;
  roles: string[];
}

export interface ActionEntry {
  id: string;
  text: string;
  alt: string;
  clue: string;
  difficulty: Difficulty;
}

export interface StoryPair {
  id: string;
  genre: string;
  main: string;
  alt: string;
}

export interface ThemeEntry {
  id: string;
  clue: string;
  word: string;
}

/** Tudo o que os modos podem sortear, já filtrado pelas categorias escolhidas. */
export interface ContentSource {
  words: WordEntry[];
  questions: QuestionPair[];
  places: PlaceEntry[];
  actions: ActionEntry[];
  drawings: ActionEntry[];
  stories: StoryPair[];
  themes: ThemeEntry[];
}
