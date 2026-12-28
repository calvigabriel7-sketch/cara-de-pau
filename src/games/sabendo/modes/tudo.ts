import type { Id } from '../../../engine/types';
import { inGame, laterTurn, openRound, pay, planAt, sideOf, upTo, type Rules } from '../core';
import { pickCat } from '../draw';
import { betWin, isFinale } from '../score';
import type { Level, SabendoState } from '../types';
import { byScore, end } from '../verdict';

/** Combina a pergunta da vez, com a categoria à vista: é sobre ela que se aposta. */
function offer(g: SabendoState, level: Level): SabendoState {
  const [cat, next] = pickCat(g, level);
  const who = g.order[g.turn]!;
  // Quem está zerado joga uma pergunta de resgate, sem apostar.
  return upTo(next, level, cat, g.score[who]! > 0 ? 'aposta' : 'vez');
}
const levelOf = (g: SabendoState, round: number): Level => (isFinale({ ...g, round }) && g.options.difficulty === 'misturado' ? 'dificil' : planAt(g, round - 1));
export const isRescue = (g: SabendoState) => g.mode === 'tudo' && g.score[g.order[g.turn]!]! <= 0;

export const tudo: Rules = {
  open: (g) => { const n = openRound(g, 1, levelOf(g, 1)); return offer(n, n.up.level); },
  judge: (g) => {
    const q = g.q!;
    if (q.rescue) return q.result === 'certo' ? pay(g, q.by, g.options.minBet * 2) : g;
    const after = pay(g, q.by, q.result === 'certo' ? betWin(g, q.level, g.bet) : -g.bet);
    return after.score[q.by]! <= 0 && g.options.broke === 'sai' ? { ...after, outAt: { ...after.outAt, [q.by]: g.round } } : after;
  },
  next: (g) => {
    if (inGame(g).length < 2) return end(g);
    const later = laterTurn(g);
    if (later !== null) return offer({ ...g, turn: later }, g.up.level);
    if (g.round >= g.options.rounds) return end(g);
    const next = openRound(g, g.round + 1, levelOf(g, g.round + 1));
    return offer(next, next.up.level);
  },
  verdict: (g) => byScore(g, {
    one: 'Apostou e levou', many: 'Apostaram e levaram', nobody: ['A banca agradece', 'Todo mundo ficou sem nada.'],
    facts: (id: Id) => (g.score[id]! >= g.options.start * 3 ? [`${sideOf(g, id).name} multiplicou os pontos por ${Math.floor(g.score[id]! / g.options.start)}.`] : []),
  }),
};
