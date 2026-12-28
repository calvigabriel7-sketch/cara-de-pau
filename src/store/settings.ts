import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ADULT_CATEGORY, DEFAULT_CATEGORIES } from '../content';
import { resolveOptions } from '../engine/options';
import type { OptionValue } from '../engine/option-types';
import type { MatchOptions, ModeId } from '../engine/types';
import { GAMES, listing, type Listing } from '../games/catalog';
import { isGame } from '../games/families';
import type { GameId, PlayId, Variant } from '../games/types';
import { persisted } from './storage';
import { SETTINGS_MIGRATIONS } from './upgrade';

export type Theme = 'noite' | 'sol';
type Saved = Record<string, OptionValue>;
/** Onde ficam as escolhas. Em jogo com modalidades, cada uma tem o próprio lugar, e o do jogo só guarda qual está valendo. */
export type SaveKey = PlayId | `${GameId}:${string}`;
export type Choices = Partial<Record<SaveKey, Saved>>;

interface SettingsData {
  theme: Theme;
  sound: boolean;
  haptics: boolean;
  /** Animações intensas: confete, giros e tremores. */
  motion: boolean;
  adult: boolean;
  categories: string[];
  /** Últimas escolhas de cada jogo, separadas. */
  perMode: Choices;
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
  setOption: (id: SaveKey, key: string, value: OptionValue) => void;
  /** Troca todas as escolhas do jogo por um conjunto pronto. Vazio = padrão. */
  setOptions: (id: SaveKey, patch: Saved) => void;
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

/** Modalidade que está valendo, nos jogos que têm mais de uma. */
export function chosenVariant(id: PlayId, saved: Choices = useSettings.getState().perMode): Variant | null {
  const all = isGame(id) ? (GAMES[id].variants as Variant[] | undefined) : undefined;
  return all ? (all.find((v) => v.id === saved[id]?.['mode']) ?? all[0]!) : null;
}
export const saveKey = (id: PlayId, saved?: Choices): SaveKey => { const v = chosenVariant(id, saved); return v ? `${id as GameId}:${v.id}` : id; };
/** Ficha do que vai ser jogado: a da modalidade, quando há. */
export const nowPlaying = (id: PlayId, saved?: Choices): Listing => listing(id, chosenVariant(id, saved)?.id);
/** Padrão da ficha, com o que a modalidade muda. */
export function gameDefaults(id: GameId, saved?: Choices): Saved {
  const v = chosenVariant(id, saved);
  return { ...(GAMES[id].defaults as Saved), ...(v ? { ...(v.defaults as Saved), mode: v.id } : {}) };
}
/** Escolhas de um jogo novo: o padrão mais o que ficou salvo. */
export const gameOptions = (id: GameId, saved: Choices = useSettings.getState().perMode): object => ({ ...gameDefaults(id, saved), ...saved[saveKey(id, saved)] });
