import type { Id } from '../../../engine/types';
import { inGame, laterTurn, openRound, planAt, sideOf, upTo, type Rules } from '../core';
import { LEVELS, type Level, type SabendoState } from '../types';
import { end } from '../verdict';

const HEAL_AFTER = 3;

/** Sobe um nível a cada duas voltas, a partir da dificuldade escolhida. */
export function lapLevel(g: SabendoState, lap: number): Level {
  const { difficulty, rise } = g.options;
  if (!rise) return planAt(g, lap - 1);
  const from = difficulty === 'misturado' ? 0 : LEVELS.indexOf(difficulty);
  return LEVELS[Math.min(LEVELS.length - 1, from + Math.floor((lap - 1) / 2))]!;
}

const lap = (g: SabendoState, n: number) => { const next = openRound(g, n, lapLevel(g, n)); return upTo(next, next.up.level); };

export const sobrevivencia: Rules = {
  open: (g) => lap(g, 1),
  judge: (g) => {
    const q = g.q!;
    if (q.result === 'certo') {
      const score = { ...g.score, [q.by]: g.score[q.by]! + 1 };
      const back = g.options.heal && g.tally[q.by]!.streak % HEAL_AFTER === 0 && g.lives[q.by]! < g.options.lives;
      return back ? { ...g, score, lives: { ...g.lives, [q.by]: g.lives[q.by]! + 1 }, q: { ...q, healed: true } } : { ...g, score };
    }
    const left = g.lives[q.by]! - 1;
    return { ...g, lives: { ...g.lives, [q.by]: left }, ...(left <= 0 ? { outAt: { ...g.outAt, [q.by]: g.round } } : {}) };
  },
  next: (g) => {
    const alive = inGame(g);
    const later = laterTurn(g);
    if (alive.length === 0) {
      // Os últimos caíram na mesma volta: voltam com uma vida só, e segue até um errar sozinho.
      const back = g.order.filter((id) => g.outAt[id] === g.round);
      const outAt = Object.fromEntries(Object.entries(g.outAt).filter(([id]) => !back.includes(id)));
      return lap({ ...g, extra: true, outAt, lives: { ...g.lives, ...Object.fromEntries(back.map((id) => [id, 1])) } }, g.round + 1);
    }
    // Sobrou um. Se ele ainda não respondeu nesta volta e está por uma vida, precisa responder como os outros.
    if (alive.length === 1 && (later === null || g.lives[alive[0]!]! > 1)) return end(g);
    return later === null ? lap(g, g.round + 1) : upTo({ ...g, turn: later }, g.up.level);
  },
  verdict: (g) => {
    const champion = inGame(g)[0]!;
    // Quem caiu na mesma volta se separa pelos acertos.
    const depth = (id: Id) => (g.outAt[id] ?? Infinity) * 10_000 + g.score[id]!;
    const levels = [...new Set(g.sides.map((s) => depth(s.id)))].sort((a, b) => b - a);
    const name = sideOf(g, champion).name;
    const n = g.lives[champion]!;
    return {
      title: 'Último de pé', reason: `${name} sobrou com ${n === 1 ? 'uma vida' : `${n} vidas`} depois de ${g.round === 1 ? 'uma volta' : `${g.round} voltas`}.`, truth: `${name} resistiu ${g.round === 1 ? 'uma volta' : `${g.round} voltas`}`, tone: 'vitoria',
      places: levels.map((d) => g.sides.filter((s) => depth(s.id) === d).map((s) => s.id)), champions: [champion], points: g.score,
    };
  },
};
