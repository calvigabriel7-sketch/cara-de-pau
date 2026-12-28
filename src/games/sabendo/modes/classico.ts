import { firstRound, pay, roundsNext, type Rules } from '../core';
import { gain } from '../score';
import { byScore, end } from '../verdict';

/** Uma pergunta para cada um por rodada; todos respondem a mesma quantidade. */
export const classico: Rules = {
  open: firstRound,
  judge: (g, now) => { const q = g.q!; return pay(g, q.by, q.result === 'certo' ? gain(g, q, now) : -g.options.penalty); },
  next: (g) => roundsNext(g) ?? end(g),
  verdict: (g) => byScore(g, { one: 'Sabe tudo', many: 'Sabem tudo', nobody: ['Vexame geral', 'Ninguém saiu do zero.'] }),
};
