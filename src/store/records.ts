import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { pushHistory, updateDrought, type DrawMemory } from '../engine/draw';
import { deviceRng, uid } from '../engine/rng';
import { gameHistory, historyEntry, podium, recordGame, recordMatch, type HistoryEntry, type StatsBook } from '../engine/stats';
import type { Id, Match, ModeId, Player } from '../engine/types';
import type { GameId, GameState, PlayId } from '../games/types';
import { persisted } from './storage';

export interface Session {
  startedAt: number;
  matches: number;
  points: Record<Id, { name: string; avatar: number; points: number; wins?: number }>;
}

/** Campeonato: qualquer mistura de jogos somando no mesmo placar, até completar as partidas. */
export interface Cup extends Session {
  id: string;
  name: string;
  /** Partidas até o fim; 0 = até alguém encerrar. */
  goal: number;
  endedAt?: number;
}

/** O que um grupo salvo já jogou junto. */
export interface CrewStats extends Session {
  id: string;
  name: string;
  lastAt: number;
  games: Partial<Record<PlayId, number>>;
}

interface RecordsData {
  memory: DrawMemory;
  /** Conteúdo já sorteado nos modos de impostor, do mais antigo ao mais novo. */
  recent: string[];
  /** O mesmo para cada um dos outros jogos. */
  seen: Partial<Record<GameId, string[]>>;
  /** Último modo de impostor sorteado (a roleta evita repetir). */
  lastMode: ModeId | null;
  stats: StatsBook;
  history: HistoryEntry[];
  session: Session | null;
  cup: Cup | null;
  pastCups: Cup[];
  crews: Record<string, CrewStats>;
}

interface RecordsState extends RecordsData {
  dealt: (m: Match, special: Id[]) => void;
  /** Pergunta nova no meio da partida. */
  renewed: (contentId: string) => void;
  sawCards: (game: GameId, ids: readonly string[]) => void;
  finished: (m: Match, now: number, crew: Crew) => void;
  finishedGame: (g: GameState, now: number, crew: Crew) => void;
  startCup: (name: string, goal: number, now: number) => void;
  endCup: (now: number) => void;
  resetSession: () => void;
  resetStats: () => void;
  clearRecent: () => void;
}

type Crew = { id: string; name: string } | null;

/** Quantas cartas de cada jogo ficam lembradas para não repetir. O de perguntas tem um baralho bem maior. */
const seenLimit = (game: GameId) => (game === 'sabendo' ? 1500 : 700);
const empty = (now: number): Session => ({ startedAt: now, matches: 0, points: {} });

/** Soma uma partida em um placar qualquer (sessão, campeonato ou turma). */
function addTo<B extends Session>(board: B, players: readonly Player[], gains: Record<Id, number>, winners: readonly Id[]): B {
  const points = { ...board.points };
  for (const p of players) {
    const old = points[p.id];
    points[p.id] = { name: p.name, avatar: p.avatar, points: (old?.points ?? 0) + (gains[p.id] ?? 0), wins: (old?.wins ?? 0) + (winners.includes(p.id) ? 1 : 0) };
  }
  return { ...board, matches: board.matches + 1, points };
}

function close(s: RecordsState, id: PlayId, players: readonly Player[], gains: Record<Id, number>, winners: readonly Id[], entry: HistoryEntry, stats: StatsBook, now: number, crew: Crew): Partial<RecordsData> {
  const cup = s.cup && addTo(s.cup, players, gains, winners);
  const over = cup !== null && cup.goal > 0 && cup.matches >= cup.goal;
  const old = crew && s.crews[crew.id];
  const group = crew && addTo(old ?? { ...empty(now), id: crew.id, name: crew.name, lastAt: now, games: {} }, players, gains, winners);
  return {
    stats,
    history: [crew ? { ...entry, crew: crew.name } : entry, ...s.history].slice(0, 100),
    session: addTo(s.session ?? empty(now), players, gains, winners),
    cup: over ? null : cup,
    pastCups: over ? [{ ...cup, endedAt: now }, ...s.pastCups].slice(0, 20) : s.pastCups,
    crews: group ? { ...s.crews, [group.id]: { ...group, name: crew.name, lastAt: now, games: { ...group.games, [id]: (group.games[id] ?? 0) + 1 } } } : s.crews,
  };
}

export const useRecords = create<RecordsState>()(
  persist(
    (set) => ({
      memory: { drought: {} },
      recent: [],
      seen: {},
      lastMode: null,
      stats: {},
      history: [],
      session: null,
      cup: null,
      pastCups: [],
      crews: {},
      dealt: (m, special) =>
        set((s) => ({
          // Partida sem papel especial (facções, todos impostores) não mexe no equilíbrio.
          memory: special.length ? updateDrought(s.memory, m.seats.map((x) => x.player.id), special) : s.memory,
          recent: pushHistory(s.recent, m.content.id),
          lastMode: m.modeId,
        })),
      renewed: (contentId) => set((s) => ({ recent: pushHistory(s.recent, contentId) })),
      sawCards: (game, ids) =>
        set((s) => {
          if (!ids.length) return s;
          const fresh = new Set(ids);
          return { seen: { ...s.seen, [game]: [...(s.seen[game] ?? []).filter((x) => !fresh.has(x)), ...fresh].slice(-seenLimit(game)) } };
        }),
      finished: (m, now, crew) =>
        set((s) => close(s, m.modeId, m.seats.map((x) => x.player), m.outcome!.points, m.outcome!.winners, historyEntry(m, now), recordMatch(s.stats, m), now, crew)),
      finishedGame: (g, now, crew) =>
        set((s) => {
          const gains = podium(g.outcome!.ranking);
          return close(s, g.game, g.players, gains, g.outcome!.winners, gameHistory(g, now), recordGame(s.stats, g, gains), now, crew);
        }),
      startCup: (name, goal, now) => set({ cup: { ...empty(now), id: uid(deviceRng), name: name.trim().slice(0, 24) || 'Campeonato', goal } }),
      endCup: (now) => set((s) => ({ cup: null, pastCups: s.cup?.matches ? [{ ...s.cup, endedAt: now }, ...s.pastCups].slice(0, 20) : s.pastCups })),
      resetSession: () => set({ session: null }),
      resetStats: () => set({ stats: {}, history: [], session: null, cup: null, pastCups: [], crews: {} }),
      clearRecent: () => set({ recent: [], seen: {} }),
    }),
    persisted<RecordsState, RecordsData>('historico', 1, {}, (s) => ({
      memory: s.memory, recent: s.recent, seen: s.seen, lastMode: s.lastMode, stats: s.stats, history: s.history, session: s.session,
      cup: s.cup, pastCups: s.pastCups, crews: s.crews,
    })),
  ),
);
