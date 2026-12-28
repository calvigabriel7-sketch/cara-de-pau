import type { Id } from '../../../engine/types';
import { answerClock, firstRound, pay, roundsNext, type Rules } from '../core';
import { gain } from '../score';
import type { SabendoState } from '../types';
import { byScore, end } from '../verdict';

/** Quem pode roubar: o time seguinte ao que errou. */
const thief = (g: SabendoState): Id => g.sides[(g.sides.findIndex((s) => s.id === g.q!.by) + 1) % g.sides.length]!.id;

export const equipes: Rules = {
  open: (g) => ({ ...firstRound(g), stage: 'times' }),
  judge: (g, now) => {
    const q = g.q!;
    if (q.result === 'certo') return pay(g, q.by, gain(g, q, now));
    // Quem tenta roubar não perde nada se errar.
    if (q.steal) return g;
    const { double: _, friend: __, ...rest } = q;
    const hit = pay(g, q.by, -g.options.penalty);
    if (!g.options.steal || g.extra) return hit;
    // A mesma pergunta, sem a resposta errada e sem contar qual é a certa.
    return { ...hit, stage: 'pergunta', clock: answerClock(g, now, 10), q: { ...rest, by: thief(g), steal: true, gone: q.picked === null ? [] : [q.picked], picked: null, result: null, gain: 0, shownAt: now } };
  },
  next: (g) => roundsNext(g) ?? end(g),
  verdict: (g) => byScore(g, { one: 'Time afinado', many: 'Tudo igual', nobody: ['Faltou reunião', 'Nenhum time saiu do zero.'] }),
};
