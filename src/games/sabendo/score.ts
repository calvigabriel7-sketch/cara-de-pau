/** Contas de pontos, tempo e aposta. Tudo o que vale ponto passa por aqui. */
import { remaining } from '../../engine/clock';
import type { SabendoOptions } from './card';
import type { Asked, Level, SabendoState, Tally } from './types';

export const WORTH: Record<Level, number> = { facil: 1, medio: 1.5, dificil: 2, especialista: 3 };
export const worth = (o: Pick<SabendoOptions, 'mult'>, level: Level) => (o.mult ? WORTH[level] : 1);

/** Rodada decisiva: a última, quando está ligada, e as de desempate não. */
export const isFinale = (g: SabendoState) => g.options.finale && !g.extra && g.round === g.options.rounds && (g.mode === 'equipes' || g.mode === 'tudo');

/** Pontos de um acerto, já com nível, rapidez, dobro, rodada final e roubo. */
export function gain(g: SabendoState, q: Asked, now: number): number {
  const o = g.options;
  let n = o.points * worth(o, q.level);
  if (o.speed && g.clock) n *= 1 + 0.5 * (remaining(g.clock, now) / g.clock.total);
  if (g.passes > 0) n += o.passBonus;
  if (q.double) n *= 2;
  if (isFinale(g)) n *= 2;
  if (q.steal) n /= 2;
  return Math.round(n);
}

/** O que dá para apostar. `all` é arriscar tudo, mesmo acima do máximo. */
export function betRange(g: SabendoState, id: string): { min: number; max: number; all: number | null } {
  const o = g.options;
  const have = Math.max(0, g.score[id]!);
  const free = o.maxBet === 0 || isFinale(g);
  const max = free ? have : Math.min(have, o.maxBet);
  return { min: Math.min(o.minBet, have), max, all: have > 0 && (free || o.allIn) ? have : null };
}
export const betOk = (g: SabendoState, id: string, bet: number) => {
  const r = betRange(g, id);
  return Number.isInteger(bet) && ((bet >= r.min && bet <= r.max) || bet === r.all);
};
/** Quanto volta para quem acerta apostando `bet`. */
export const betWin = (g: SabendoState, level: Level, bet: number) => Math.round(bet * worth(g.options, level));

export const blankTally = (): Tally => ({ asked: 0, right: 0, passed: 0, skipped: 0, ms: 0, streak: 0, best: 0, cats: {} });

/** Demora demais para contar: o celular ficou de lado. */
const SLOW = 120_000;
export function counted(t: Tally, cat: string, ok: boolean, ms: number): Tally {
  const [n, hits] = t.cats[cat] ?? [0, 0];
  const streak = ok ? t.streak + 1 : 0;
  return { ...t, asked: t.asked + 1, right: t.right + (ok ? 1 : 0), ms: t.ms + Math.min(SLOW, Math.max(0, ms)), streak, best: Math.max(t.best, streak), cats: { ...t.cats, [cat]: [n + 1, hits + (ok ? 1 : 0)] } };
}
export const rate = (t: Pick<Tally, 'asked' | 'right'>) => (t.asked ? Math.round((100 * t.right) / t.asked) : 0);
