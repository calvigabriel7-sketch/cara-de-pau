import { BASE_MODES } from './modes';
import { isHostile } from './outcome';
import type { GameState, PlayId, QuizLine } from '../games/types';
import type { Id, Match, Player } from './types';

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
  /** Partidas e vitórias em cada jogo. Falta em quem só jogou antes da 2.0.0. */
  by?: Partial<Record<PlayId, { played: number; won: number }>>;
  /** Perguntas de conhecimento respondidas sozinho. Falta em quem nunca jogou. */
  quiz?: QuizLine;
}

export type StatsBook = Record<Id, PlayerStats>;

export interface HistoryEntry {
  id: string;
  at: number;
  mode: PlayId;
  title: string;
  truth: string;
  winners: string[];
  players: number;
  /** Modalidade, nos jogos que têm mais de uma. */
  variant?: string;
  /** Nome do grupo salvo que estava na roda. */
  crew?: string;
}

const blank = (id: Id): PlayerStats => ({
  id, name: '', avatar: 0, matches: 0, wins: 0, points: 0, asImpostor: 0, impostorWins: 0, caught: 0, wronglyAccused: 0, streak: 0, bestStreak: 0,
});

/** O que vale em qualquer jogo: presença, vitória, pontos e sequência. */
function tally(book: StatsBook, p: Player, id: PlayId, won: boolean, contest: boolean, points: number): PlayerStats {
  const old = book[p.id] ?? blank(p.id);
  const streak = !contest ? old.streak : won ? old.streak + 1 : 0;
  const by = old.by?.[id] ?? { played: 0, won: 0 };
  return {
    ...old, name: p.name, avatar: p.avatar, matches: old.matches + 1, wins: old.wins + (won ? 1 : 0), points: old.points + points,
    streak, bestStreak: Math.max(old.bestStreak, streak), by: { ...old.by, [id]: { played: by.played + 1, won: by.won + (won ? 1 : 0) } },
  };
}

/** Pontos de placar para jogos com escala própria: o pódio vale 3, 2 e 1. Todos empatados, ninguém pontua. */
export function podium(ranking: readonly Id[][]): Record<Id, number> {
  if (ranking.length < 2) return {};
  return Object.fromEntries(ranking.slice(0, 3).flatMap((ids, i) => (i === ranking.length - 1 ? [] : ids.map((id) => [id, 3 - i]))));
}

function addQuiz(old: QuizLine | undefined, now: QuizLine): QuizLine {
  const cats = { ...old?.cats };
  for (const [cat, [asked, right]] of Object.entries(now.cats)) cats[cat] = [(cats[cat]?.[0] ?? 0) + asked, (cats[cat]?.[1] ?? 0) + right];
  return { asked: (old?.asked ?? 0) + now.asked, right: (old?.right ?? 0) + now.right, ms: (old?.ms ?? 0) + now.ms, cats };
}
/** Acertos em cada cem perguntas, ou `null` com pouca resposta para dizer algo. */
export const quizRate = (s: Pick<PlayerStats, 'quiz'>, least = 5) => (s.quiz && s.quiz.asked >= least ? Math.round((100 * s.quiz.right) / s.quiz.asked) : null);

/** Soma um jogo que não é de impostor. Sem disputa, conta só a presença. */
export function recordGame(book: StatsBook, g: GameState, gains: Record<Id, number>): StatsBook {
  const next = { ...book };
  const { winners, bench = [], quiz = {} } = g.outcome!;
  for (const p of g.players.filter((x) => !bench.includes(x.id))) {
    const s = tally(book, p, g.game, winners.includes(p.id), winners.length > 0, gains[p.id] ?? 0);
    next[p.id] = quiz[p.id] ? { ...s, quiz: addQuiz(s.quiz, quiz[p.id]!) } : s;
  }
  return next;
}

export const gameHistory = (g: GameState, at: number): HistoryEntry => ({
  id: g.id, at, mode: g.game, title: g.outcome!.title, truth: g.outcome!.truth,
  winners: g.players.filter((p) => g.outcome!.winners.includes(p.id)).map((p) => p.name),
  players: g.players.length, ...(g.outcome!.variant ? { variant: g.outcome!.variant } : {}),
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
    const won = m.outcome.winners.includes(player.id);
    const s = tally(next, player, m.modeId, won, true, m.outcome.points[player.id] ?? 0);
    const hostile = isHostile(role) && roleCounts;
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
    ...make('sabido', 'Sabe-tudo', top((s) => quizRate(s, 20) ?? 0), (s) => `${quizRate(s, 20)}% de acerto em ${s.quiz!.asked} perguntas`),
    ...make('presenca', 'Figurinha carimbada', top((s) => s.matches), (s) => plural(s.matches, 'partida', 'partidas')),
  ];
}

export interface RankRow { id: Id; name: string; avatar: number; points: number; place: number }

/** Classificação com empates dividindo a mesma posição. */
export function ranking(points: Record<Id, { name: string; avatar: number; points: number }>): RankRow[] {
  const rows = Object.entries(points).map(([id, p]) => ({ id, ...p })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'pt-BR'));
  return rows.map((r) => ({ ...r, place: rows.findIndex((x) => x.points === r.points) + 1 }));
}
