import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uid } from '../engine/rng';
import type { CustomItem, GameId } from '../games/types';
import { persisted } from './storage';

interface OwnData {
  /** O que a turma escreveu para cada jogo. */
  items: Partial<Record<GameId, CustomItem[]>>;
}

interface OwnState extends OwnData {
  /** Uma por linha. Devolve quantas entraram; repetidas ficam de fora. */
  add: (game: GameId, kind: string, input: string) => number;
  edit: (game: GameId, id: string, text: string) => void;
  remove: (game: GameId, id: string) => void;
  /** Conteúdo com campos próprios, já conferido por quem chama: entra inteiro. Com `id`, troca o que havia. */
  put: (game: GameId, kind: string, texts: readonly string[], id?: string) => number;
}

export const OWN_TEXT_LIMIT = 160;
export const OWN_LIMIT = 500;
const clean = (t: string) => t.trim().replace(/\s+/g, ' ').slice(0, OWN_TEXT_LIMIT);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const useOwn = create<OwnState>()(
  persist(
    (set, get) => ({
      items: {},
      add(game, kind, input) {
        const now = get().items[game] ?? [];
        const fresh: CustomItem[] = [];
        for (const text of input.split('\n').map(clean).filter(Boolean)) {
          if (now.length + fresh.length >= OWN_LIMIT) break;
          if (![...now, ...fresh].some((x) => x.kind === kind && same(x.text, text))) fresh.push({ id: uid(), kind, text });
        }
        if (fresh.length) set((s) => ({ items: { ...s.items, [game]: [...fresh, ...now] } }));
        return fresh.length;
      },
      edit: (game, id, text) => clean(text) && set((s) => ({ items: { ...s.items, [game]: (s.items[game] ?? []).map((x) => (x.id === id ? { ...x, text: clean(text) } : x)) } })),
      put(game, kind, texts, id) {
        const now = get().items[game] ?? [];
        if (id) {
          set((s) => ({ items: { ...s.items, [game]: now.map((x) => (x.id === id ? { ...x, text: texts[0]! } : x)) } }));
          return 1;
        }
        const fresh = texts.filter((t, i) => texts.indexOf(t) === i && !now.some((x) => x.text === t)).slice(0, Math.max(0, OWN_LIMIT - now.length)).map((text) => ({ id: uid(), kind, text }));
        if (fresh.length) set((s) => ({ items: { ...s.items, [game]: [...fresh, ...now] } }));
        return fresh.length;
      },
      remove: (game, id) => set((s) => ({ items: { ...s.items, [game]: (s.items[game] ?? []).filter((x) => x.id !== id) } })),
    }),
    persisted<OwnState, OwnData>('proprios', 1, {}, (s) => ({ items: s.items })),
  ),
);

export const ownItems = (game: GameId): CustomItem[] => useOwn.getState().items[game] ?? [];
