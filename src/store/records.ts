import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { pushHistory, updateDrought, type DrawMemory } from '../engine/draw';
import { historyEntry, recordMatch, type HistoryEntry, type StatsBook } from '../engine/stats';
import type { Id, Match, ModeId } from '../engine/types';
import { persisted } from './storage';

export interface Session {
  startedAt: number;
  matches: number;
  points: Record<Id, { name: string; avatar: number; points: number }>;
}

interface RecordsData {
  memory: DrawMemory;
  /** Conteúdo já sorteado, do mais antigo ao mais novo. */
  recent: string[];
  lastMode: ModeId | null;
  stats: StatsBook;
  history: HistoryEntry[];
  session: Session | null;
}

interface RecordsState extends RecordsData {
  dealt: (m: Match, special: Id[]) => void;
  /** Pergunta nova no meio da partida. */
  renewed: (contentId: string) => void;
  finished: (m: Match, now: number) => void;
  resetSession: () => void;
  resetStats: () => void;
  clearRecent: () => void;
}

export const useRecords = create<RecordsState>()(
  persist(
    (set) => ({
      memory: { drought: {} },
      recent: [],
      lastMode: null,
      stats: {},
      history: [],
      session: null,
      dealt: (m, special) =>
        set((s) => ({
          // Partida sem papel especial (facções, todos impostores) não mexe no equilíbrio.
          memory: special.length ? updateDrought(s.memory, m.seats.map((x) => x.player.id), special) : s.memory,
          recent: pushHistory(s.recent, m.content.id),
          lastMode: m.modeId,
        })),
      renewed: (contentId) => set((s) => ({ recent: pushHistory(s.recent, contentId) })),
      finished: (m, now) =>
        set((s) => {
          const points = { ...s.session?.points };
          for (const { player } of m.seats)
            points[player.id] = { name: player.name, avatar: player.avatar, points: (points[player.id]?.points ?? 0) + (m.outcome!.points[player.id] ?? 0) };
          return {
            stats: recordMatch(s.stats, m),
            history: [historyEntry(m, now), ...s.history].slice(0, 100),
            session: { startedAt: s.session?.startedAt ?? now, matches: (s.session?.matches ?? 0) + 1, points },
          };
        }),
      resetSession: () => set({ session: null }),
      resetStats: () => set({ stats: {}, history: [], session: null }),
      clearRecent: () => set({ recent: [] }),
    }),
    persisted<RecordsState, RecordsData>('historico', 1, {}, (s) => ({
      memory: s.memory, recent: s.recent, lastMode: s.lastMode, stats: s.stats, history: s.history, session: s.session,
    })),
  ),
);
