import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ADULT_CATEGORY, DEFAULT_CATEGORIES } from '../content';
import { resolveOptions } from '../engine/options';
import type { OptionValue } from '../engine/option-types';
import type { MatchOptions, ModeId } from '../engine/types';
import { GAMES } from '../games/catalog';
import type { GameId, PlayId } from '../games/types';
import { persisted } from './storage';
import { SETTINGS_MIGRATIONS } from './upgrade';

export type Theme = 'noite' | 'sol';
type Saved = Record<string, OptionValue>;

interface SettingsData {
  theme: Theme;
  sound: boolean;
  haptics: boolean;
  /** Animações intensas: confete, giros e tremores. */
  motion: boolean;
  adult: boolean;
  categories: string[];
  /** Últimas escolhas de cada jogo, separadas. */
  perMode: Partial<Record<PlayId, Saved>>;
  favorites: PlayId[];
  recentModes: PlayId[];
  lastMode: PlayId | null;
  seenVersion: string | null;
}

interface SettingsState extends SettingsData {
  set: (patch: Partial<Pick<SettingsData, 'theme' | 'sound' | 'haptics' | 'motion' | 'seenVersion'>>) => void;
  setAdult: (on: boolean) => void;
  setCategories: (ids: string[]) => void;
  toggleCategory: (id: string) => void;
  setOption: (id: PlayId, key: string, value: OptionValue) => void;
  /** Troca todas as escolhas do jogo por um conjunto pronto. Vazio = padrão. */
  setOptions: (id: PlayId, patch: Saved) => void;
  toggleFavorite: (id: PlayId) => void;
  played: (id: PlayId) => void;
}

const pick = (s: SettingsState): SettingsData => ({
  theme: s.theme, sound: s.sound, haptics: s.haptics, motion: s.motion, adult: s.adult, categories: s.categories,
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
      setOption: (id, key, value) => set((s) => ({ perMode: { ...s.perMode, [id]: { ...s.perMode[id], [key]: value } } })),
      setOptions: (id, patch) => set((s) => ({ perMode: { ...s.perMode, [id]: patch } })),
      toggleFavorite: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((m) => m !== id) : [...s.favorites, id] })),
      played: (id) => set((s) => ({ lastMode: id, recentModes: [id, ...s.recentModes.filter((m) => m !== id)].slice(0, 6) })),
    }),
    persisted<SettingsState, SettingsData>('ajustes', 3, SETTINGS_MIGRATIONS, pick),
  ),
);

export const modeOptions = (mode: ModeId): MatchOptions => resolveOptions(mode, useSettings.getState().perMode[mode] as Partial<MatchOptions>);

/** Escolhas de um jogo novo: o padrão da ficha mais o que ficou salvo. */
export const gameOptions = (id: GameId): object => ({ ...GAMES[id].defaults, ...useSettings.getState().perMode[id] });
