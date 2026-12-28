import type { Id } from '../../../engine/types';
import { answerClock, firstRound, pay, roundsNext, type Rules } from '../core';
import { gain } from '../score';
import type { SabendoState } from '../types';
import { byScore, end } from '../verdict';

/** Limite de verdade: a pergunta nunca volta para quem já esteve com ela. */
export const passLimit = (g: SabendoState) => Math.min(g.options.passes, g.order.length - 1);
export const canPass = (g: SabendoState) => g.stage === 'pergunta' && g.mode === 'passa' && g.passes < passLimit(g);
export const passTarget = (g: SabendoState): Id => g.order[(g.order.indexOf(g.q!.by) + 1) % g.order.length]!;

/** Empurra a mesma pergunta para o próximo, com o tempo cheio. */
export function pass(g: SabendoState, now: number): SabendoState {
  if (!canPass(g)) return g;
  const q = g.q!;
  const t = g.tally[q.by]!;
  const paid = g.options.passCost ? { ...g.score, [q.by]: g.score[q.by]! - g.options.passCost } : g.score;
  return {
    ...g, score: paid, passes: g.passes + 1, tally: { ...g.tally, [q.by]: { ...t, passed: t.passed + 1 } }, clock: answerClock(g, now),
    // Ajuda usada por um não vale para o outro, menos as respostas já cortadas, que todos viram.
    q: { id: q.id, cat: q.cat, level: q.level, text: q.text, options: q.options, right: q.right, why: q.why, by: passTarget(g), from: q.from, shownAt: now, picked: null, gone: q.gone, result: null, gain: 0, ms: 0 },
  };
}

export const passa: Rules = {
  open: firstRound,
  judge: (g, now) => {
    const q = g.q!;
    if (q.result === 'certo') return pay(g, q.by, gain(g, q, now));
    // Só quem arriscou uma resposta paga pelo erro.
    return q.result === 'errado' ? pay(g, q.by, -g.options.penalty) : g;
  },
  // A próxima pergunta é de quem vem depois do dono desta, não de quem respondeu.
  next: (g) => roundsNext(g) ?? end(g),
  verdict: (g) => byScore(g, { one: 'Não passou em branco', many: 'Não passaram em branco', nobody: ['Passou e ninguém pegou', 'Ninguém saiu do zero.'] }),
};
