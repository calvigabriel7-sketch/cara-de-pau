import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ADULT_CATEGORY, DEFAULT_CATEGORIES } from '../content';
import { DEFAULT_OPTIONS, resolveOptions, SHARED_KEYS, type PerMode } from '../engine/options';
import type { MatchOptions, ModeId, OptionKey } from '../engine/types';
import { persisted } from './storage';
import { SETTINGS_MIGRATIONS } from './upgrade';

export type Theme = 'noite' | 'sol';

interface SettingsData {
  theme: Theme;
  sound: boolean;
  haptics: boolean;
  /** Animações intensas: confete, giros e tremores. */
  motion: boolean;
  adult: boolean;
  categories: string[];
  shared: Partial<MatchOptions>;
  perMode: PerMode;
  favorites: ModeId[];
  recentModes: ModeId[];
  lastMode: ModeId | null;
  seenVersion: string | null;
}

interface SettingsState extends SettingsData {
  set: (patch: Partial<Pick<SettingsData, 'theme' | 'sound' | 'haptics' | 'motion' | 'seenVersion'>>) => void;
  setAdult: (on: boolean) => void;
  setCategories: (ids: string[]) => void;
  toggleCategory: (id: string) => void;
  setOption: <K extends OptionKey>(mode: ModeId, key: K, value: MatchOptions[K]) => void;
  resetOptions: (mode: ModeId) => void;
  toggleFavorite: (mode: ModeId) => void;
  played: (mode: ModeId) => void;
}

const pick = (s: SettingsState): SettingsData => ({
  theme: s.theme, sound: s.sound, haptics: s.haptics, motion: s.motion, adult: s.adult, categories: s.categories, shared: s.shared,
  perMode: s.perMode, favorites: s.favorites, recentModes: s.recentModes, lastMode: s.lastMode, seenVersion: s.seenVersion,
});

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'noite',
      sound: true,
      haptics: true,
      motion: true,
      adult: false,
      categories: DEFAULT_CATEGORIES,
      shared: {},
      perMode: {},
      favorites: [],
      recentModes: [],
      lastMode: null,
      seenVersion: null,
      set: (patch) => set(patch),
      setAdult: (on) =>
        set((s) => ({
          adult: on,
          categories: on ? [...new Set([...s.categories, ADULT_CATEGORY])] : s.categories.filter((c) => c !== ADULT_CATEGORY),
        })),
      setCategories: (categories) => set({ categories }),
      toggleCategory: (id) => set((s) => ({ categories: s.categories.includes(id) ? s.categories.filter((c) => c !== id) : [...s.categories, id] })),
      setOption: (mode, key, value) =>
        set((s) =>
          SHARED_KEYS.includes(key)
            ? { shared: { ...s.shared, [key]: value } }
            : { perMode: { ...s.perMode, [mode]: { ...s.perMode[mode], [key]: value } } },
        ),
      resetOptions: (mode) => set((s) => ({ perMode: { ...s.perMode, [mode]: {} }, shared: {} })),
      toggleFavorite: (mode) => set((s) => ({ favorites: s.favorites.includes(mode) ? s.favorites.filter((m) => m !== mode) : [...s.favorites, mode] })),
      played: (mode) => set((s) => ({ lastMode: mode, recentModes: [mode, ...s.recentModes.filter((m) => m !== mode)].slice(0, 4) })),
    }),
    persisted<SettingsState, SettingsData>('ajustes', 2, SETTINGS_MIGRATIONS, pick),
  ),
);

export const optionsFor = (mode: ModeId): MatchOptions => {
  const { shared, perMode } = useSettings.getState();
  return resolveOptions(mode, shared, perMode);
};

export function useOptions(mode: ModeId): MatchOptions {
  const shared = useSettings((s) => s.shared);
  const perMode = useSettings((s) => s.perMode);
  return resolveOptions(mode, shared, perMode);
}

export { DEFAULT_OPTIONS };
