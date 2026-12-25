import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { exportCategories, importCategories, parseWordLines, type CustomCategory, type CustomWord } from '../content/custom';
import { uid } from '../engine/rng';
import { useSettings } from './settings';
import { persisted } from './storage';

interface WordsData {
  categories: CustomCategory[];
}

interface WordsState extends WordsData {
  create: (name: string) => string;
  rename: (id: string, name: string) => void;
  remove: (id: string) => void;
  addWords: (id: string, input: string) => number;
  editWord: (id: string, word: CustomWord) => void;
  removeWord: (id: string, wordId: string) => void;
  importJson: (json: string) => number;
  exportJson: () => string;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const useWords = create<WordsState>()(
  persist(
    (set, get) => {
      const edit = (id: string, fn: (c: CustomCategory) => CustomCategory) => set((s) => ({ categories: s.categories.map((c) => (c.id === id ? fn(c) : c)) }));
      const select = (ids: string[]) => {
        const s = useSettings.getState();
        s.setCategories([...new Set([...s.categories, ...ids])]);
      };
      return {
        categories: [],
        create(name) {
          const id = `custom-${uid()}`;
          set((s) => ({ categories: [...s.categories, { id, name: name.trim().slice(0, 40) || 'Sem nome', words: [] }] }));
          select([id]);
          return id;
        },
        rename: (id, name) => name.trim() && edit(id, (c) => ({ ...c, name: name.trim().slice(0, 40) })),
        remove(id) {
          set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
          const s = useSettings.getState();
          s.setCategories(s.categories.filter((c) => c !== id));
        },
        addWords(id, input) {
          const current = get().categories.find((c) => c.id === id)?.words ?? [];
          const fresh = parseWordLines(input).filter((w, i, all) => !current.some((x) => same(x.word, w.word)) && all.findIndex((x) => same(x.word, w.word)) === i);
          edit(id, (c) => ({ ...c, words: [...fresh.map((w) => ({ ...w, id: uid() })), ...c.words] }));
          return fresh.length;
        },
        editWord: (id, word) => edit(id, (c) => ({ ...c, words: c.words.map((w) => (w.id === word.id ? word : w)) })),
        removeWord: (id, wordId) => edit(id, (c) => ({ ...c, words: c.words.filter((w) => w.id !== wordId) })),
        importJson(json) {
          const list = importCategories(json);
          set((s) => ({ categories: [...s.categories, ...list] }));
          select(list.map((c) => c.id));
          return list.length;
        },
        exportJson: () => exportCategories(get().categories),
      };
    },
    persisted<WordsState, WordsData>('categorias', 1, {}, (s) => ({ categories: s.categories })),
  ),
);
