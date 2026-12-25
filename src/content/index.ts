import type { ContentSource, WordEntry } from '../engine/content-types';
import { ACTIONS, DRAWINGS } from './actions';
import type { CustomCategory } from './custom';
import { customWords } from './custom';
import { PLACES } from './places';
import { QUESTIONS } from './questions';
import { STORIES } from './stories';
import { THEMES } from './themes';
import { RAW_CATEGORIES, WORDS } from './words';

export interface CategoryInfo {
  id: string;
  name: string;
  adult: boolean;
  custom: boolean;
  count: number;
}

export const BUILTIN_CATEGORIES: CategoryInfo[] = RAW_CATEGORIES.map((c) => ({
  id: c.id, name: c.name, adult: c.adult ?? false, custom: false, count: WORDS.filter((w) => w.categoryId === c.id).length,
}));

export const DEFAULT_CATEGORIES = BUILTIN_CATEGORIES.filter((c) => !c.adult).map((c) => c.id);
export const ADULT_CATEGORY = 'adulto';

export const allCategories = (custom: CustomCategory[]): CategoryInfo[] => [
  ...BUILTIN_CATEGORIES,
  ...custom.map((c) => ({ id: c.id, name: c.name, adult: false, custom: true, count: c.words.length })),
];

/** Monta o que pode ser sorteado. Conteúdo adulto só entra com `adult` ligado, mesmo que a categoria esteja marcada. */
export function buildSource(selected: readonly string[], custom: CustomCategory[], adult: boolean): ContentSource {
  const pick = new Set(selected);
  const words: WordEntry[] = [
    ...WORDS.filter((w) => pick.has(w.categoryId) && (adult || !w.adult)),
    ...custom.filter((c) => pick.has(c.id)).flatMap(customWords),
  ];
  return {
    words,
    questions: QUESTIONS.filter((q) => adult || !q.adult),
    places: PLACES,
    actions: ACTIONS,
    drawings: DRAWINGS,
    stories: STORIES,
    themes: THEMES,
  };
}

export { ACTIONS, DRAWINGS, PLACES, QUESTIONS, STORIES, THEMES, WORDS };
