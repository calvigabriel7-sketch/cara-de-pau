import { BASE_MODES } from './modes';
import { isHostile } from './outcome';
import type { Id, Match, ModeId } from './types';

export interface PlayerStats {
  id: Id;
  name: string;
  avatar: number;
  matches: number;
  wins: number;
  points: number;
  /** Partidas em papel oculto (impostor, infiltrado, blefador, quem sabia demais). */
  asImpostor: number;
  impostorWins: number;
  /** Vezes em papel oculto e eliminado pela roda. */
  caught: number;
  /** Vezes eliminado ou acusado pelo grupo sem dever nada. */
  wronglyAccused: number;
  streak: number;
  bestStreak: number;
}

export type StatsBook = Record<Id, PlayerStats>;

export interface HistoryEntry {
  id: string;
  at: number;
  mode: ModeId;
  title: string;
  truth: string;
  winners: string[];
  players: number;
}

const blank = (id: Id): PlayerStats => ({
  id, name: '', avatar: 0, matches: 0, wins: 0, points: 0, asImpostor: 0, impostorWins: 0, caught: 0, wronglyAccused: 0, streak: 0, bestStreak: 0,
});

/** Soma uma partida encerrada às estatísticas. */
export function recordMatch(book: StatsBook, m: Match): StatsBook {
  if (!m.outcome) throw new Error('Partida sem resultado');
  const next = { ...book };
  const scenario = BASE_MODES[m.base].ballot === 'cenario';
  const accused = new Set(m.log.flatMap((l) => (scenario ? (l.tally?.decided ?? []) : l.outs)));
  // Com todos impostores não há mérito nem culpa individual no papel.
  const roleCounts = m.scenario !== 'todos';
  for (const { player, role } of m.seats) {
    const s = { ...(next[player.id] ?? blank(player.id)), name: player.name, avatar: player.avatar };
    const won = m.outcome.winners.includes(player.id);
    const hostile = isHostile(role) && roleCounts;
    s.matches++;
    s.points += m.outcome.points[player.id] ?? 0;
    if (won) {
      s.wins++;
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
    } else s.streak = 0;
    if (hostile) {
      s.asImpostor++;
      if (won) s.impostorWins++;
      if (accused.has(player.id)) s.caught++;
    } else if (accused.has(player.id) && role === 'comum') s.wronglyAccused++;
    next[player.id] = s;
  }
  return next;
}

export const historyEntry = (m: Match, at: number): HistoryEntry => ({
  id: m.id, at, mode: m.modeId, title: m.outcome!.title, truth: m.content.truth,
  winners: m.seats.filter((s) => m.outcome!.winners.includes(s.player.id)).map((s) => s.player.name),
  players: m.seats.length,
});

export interface Trophy { key: string; title: string; name: string; avatar: number; value: string }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Destaques gerais. Só entra quem tem feito de verdade. */
export function trophies(book: StatsBook): Trophy[] {
  const all = Object.values(book);
  const top = (score: (s: PlayerStats) => number) => all.filter((s) => score(s) > 0).sort((a, b) => score(b) - score(a) || b.matches - a.matches)[0];
  const make = (key: string, title: string, s: PlayerStats | undefined, value: (s: PlayerStats) => string): Trophy[] =>
    s ? [{ key, title, name: s.name, avatar: s.avatar, value: value(s) }] : [];
  return [
    ...make('impostor', 'Melhor impostor', top((s) => s.impostorWins), (s) => `${plural(s.impostorWins, 'vitória', 'vitórias')} em ${s.asImpostor}`),
    ...make('pego', 'Mais descoberto', top((s) => s.caught), (s) => plural(s.caught, 'vez', 'vezes')),
    ...make('injusticado', 'Mais acusado sem culpa', top((s) => s.wronglyAccused), (s) => plural(s.wronglyAccused, 'vez', 'vezes')),
    ...make('sequencia', 'Maior sequência', top((s) => (s.bestStreak > 1 ? s.bestStreak : 0)), (s) => `${s.bestStreak} vitórias seguidas`),
    ...make('presenca', 'Figurinha carimbada', top((s) => s.matches), (s) => plural(s.matches, 'partida', 'partidas')),
  ];
}

export interface RankRow { id: Id; name: string; avatar: number; points: number; place: number }

/** Classificação com empates dividindo a mesma posição. */
export function ranking(points: Record<Id, { name: string; avatar: number; points: number }>): RankRow[] {
  const rows = Object.entries(points).map(([id, p]) => ({ id, ...p })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'pt-BR'));
  return rows.map((r) => ({ ...r, place: rows.findIndex((x) => x.points === r.points) + 1 }));
}
