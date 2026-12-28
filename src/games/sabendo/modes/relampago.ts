import { extendClock, newClock, remaining, startClock } from '../../../engine/clock';
import { laterTurn, pay, planAt, put, upTo, type Rules } from '../core';
import type { SabendoState } from '../types';
import { byScore, end } from '../verdict';

const PENALTY_SECONDS = 5;
/** Quantas perguntas a pessoa já viu na vez dela: é o que escolhe o nível da próxima. */
const seen = (g: SabendoState) => { const t = g.tally[g.order[g.turn]!]!; return t.asked + t.skipped; };

export const startRun = (g: SabendoState, now: number): SabendoState => ({ ...put(g, g.order[g.turn]!, planAt(g, 0), null, now), clock: startClock(newClock(g.options.run)!, now) });
/** A próxima entra na hora, sem parar o relógio. */
const another = (g: SabendoState, now: number): SabendoState => put(g, g.order[g.turn]!, planAt(g, seen(g)), null, now);
export const stopRun = (g: SabendoState): SabendoState => ({ ...g, stage: 'volta', clock: null });

export function skip(g: SabendoState, now: number): SabendoState {
  if (g.mode !== 'relampago' || g.stage !== 'pergunta' || !g.options.skip) return g;
  const t = g.tally[g.q!.by]!;
  return another({ ...g, tally: { ...g.tally, [g.q!.by]: { ...t, skipped: t.skipped + 1, streak: 0 } } }, now);
}

export const relampago: Rules = {
  open: (g) => upTo(g, planAt(g, 0)),
  judge: (after, now) => {
    const q = after.q!;
    const o = after.options;
    // O relógio parou na anotação; aqui ele segue de onde estava.
    const clock = after.clock!;
    if (q.result === 'certo') return another({ ...pay(after, q.by, o.points), clock }, now);
    const paid = o.wrong === 'pontos' ? pay(after, q.by, -Math.round(o.points / 2)) : after;
    const late = o.wrong === 'tempo' ? extendClock(clock, -PENALTY_SECONDS, now) : clock;
    return remaining(late, now) <= 0 ? stopRun(paid) : another({ ...paid, clock: { ...late, total: clock.total } }, now);
  },
  next: (g) => { const later = laterTurn(g); return later === null ? end(g) : upTo({ ...g, turn: later }, planAt(g, 0)); },
  verdict: (g) => byScore(g, { one: 'Mais rápido que o apito', many: 'Chegaram juntos', nobody: ['Curto-circuito', 'Ninguém fez ponto a tempo.'], tie: (id) => g.tally[id]!.right * 1000 - (g.tally[id]!.asked - g.tally[id]!.right) }),
};
