import type { Id } from '../../engine/types';
import { at, base, byPoints, deckOf, idsOf, nameOf, NO_CARDS, OWN, plural, poolOf, zero } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import { PACKS, type EscolhaOptions } from './card';
import { DILEMMAS, type Dilemma } from './content';

export type Side = 'a' | 'b';
export interface Answer { mine: Side; guess: Side | null }

export interface Round { a: string; b: string; count: Record<Side, number>; answers: Record<Id, Answer>; hits: Id[] }

export interface EscolhaState extends GameState<EscolhaOptions> {
  stage: 'dilema' | 'voto' | 'mostra' | 'resultado';
  deck: Pick<Dilemma, 'id' | 'a' | 'b'>[];
  at: number;
  answers: Record<Id, Answer>;
  points: Record<Id, number>;
  log: Round[];
}

type Pre = Pick<Setup<EscolhaOptions>, 'options' | 'custom' | 'adult'>;
const REACH = { leve: ['facil'], medio: ['facil', 'medio'], tudo: ['facil', 'medio', 'dificil'] };

/** Dilema escrito pela turma: precisa ter as duas opções. */
const own = (s: Pre): Dilemma[] => OWN(s.custom).flatMap((c) => {
  const [a, b] = c.text.split('/').map((x) => x.trim());
  return a && b ? [{ ...c, a, b }] : [];
});
const pool = (s: Pre) => poolOf<Dilemma>([...DILEMMAS, ...own(s)], { packs: s.options.packs }, s.adult, PACKS.filter((p) => p.adult).map((p) => p.id)).filter((c) => c.level === 'livre' || REACH[s.options.heat].includes(c.level));
export const problem = (s: Pre) => (pool(s).length ? null : NO_CARDS);

export function create(s: Setup<EscolhaOptions>): EscolhaState {
  const deck = deckOf(s.rng, pool(s), s.recent, s.options.rounds + 20).map(({ id, a, b }) => ({ id, a, b }));
  if (!deck.length) throw new Error(NO_CARDS);
  return { ...base('escolha', s, 'dilema'), stage: 'dilema', deck, at: 0, answers: {}, points: zero(s.players.map((p) => p.id)), log: [], used: [deck[0]!.id] };
}

export const total = (g: EscolhaState) => Math.min(g.options.rounds, g.deck.length);
export const now = (g: EscolhaState) => g.deck[g.at]!;
export const voter = (g: EscolhaState) => g.players.find((p) => !(p.id in g.answers)) ?? null;
/** Só há palpite quando cada um escolhe no celular. */
export const predicts = (g: EscolhaState) => g.options.vote === 'secreta' && g.options.predict;

const show = (g: EscolhaState): EscolhaState => ({ ...g, stage: 'dilema', answers: {}, used: g.used.includes(now(g).id) ? g.used : [...g.used, now(g).id] });
export const swap = (g: EscolhaState): EscolhaState => (at(g, 'dilema'), g.at + 1 < g.deck.length ? show({ ...g, at: g.at + 1 }) : g);
export const openVote = (g: EscolhaState): EscolhaState => (at(g, 'dilema'), { ...g, stage: 'voto', answers: {} });

export function answer(g: EscolhaState, by: Id, mine: Side, guess: Side | null = null): EscolhaState {
  at(g, 'voto');
  if (voter(g)?.id !== by) throw new Error('Não é a vez dessa pessoa');
  if (predicts(g) && !guess) throw new Error('Falta o palpite');
  const next = { ...g, answers: { ...g.answers, [by]: { mine, guess: predicts(g) ? guess : null } } };
  if (voter(next)) return next;
  const all = Object.values(next.answers);
  return close(next, { a: all.filter((x) => x.mine === 'a').length, b: all.filter((x) => x.mine === 'b').length });
}

/** Mãos levantadas: a roda conta um lado, e o outro é o resto. */
export function hands(g: EscolhaState, a: number): EscolhaState {
  at(g, 'voto');
  if (!Number.isInteger(a) || a < 0 || a > g.players.length) throw new Error('Contagem inválida');
  return close(g, { a, b: g.players.length - a });
}

export const majority = (c: Record<Side, number>): Side | null => (c.a === c.b ? null : c.a > c.b ? 'a' : 'b');

function close(g: EscolhaState, count: Record<Side, number>): EscolhaState {
  const top = majority(count);
  const hits = top ? idsOf(g).filter((id) => g.answers[id]?.guess === top) : [];
  const points = { ...g.points };
  for (const id of hits) points[id]!++;
  const { a, b } = now(g);
  return { ...g, stage: 'mostra', points, log: [...g.log, { a, b, count, answers: g.answers, hits }] };
}

export function next(g: EscolhaState): EscolhaState {
  at(g, 'mostra');
  return g.log.length >= total(g) || g.at + 1 >= g.deck.length ? finish(g) : show({ ...g, at: g.at + 1 });
}

export const finish = (g: EscolhaState): EscolhaState => (at(g, 'mostra', 'dilema'), { ...g, stage: 'resultado', outcome: outcome(g) });

function outcome(g: EscolhaState): GameOutcome {
  const truth = plural(g.log.length, 'escolha', 'escolhas');
  const highlights: string[] = [];
  const tight = g.log.filter((l) => l.count.a === l.count.b).length;
  if (tight) highlights.push(`A roda rachou ao meio ${plural(tight, 'vez', 'vezes')}.`);
  const whole = g.log.filter((l) => !l.count.a || !l.count.b).at(-1);
  if (whole) highlights.push(`Unanimidade: ${whole.count.a ? whole.a : whole.b}.`);
  const contrary = idsOf(g).map((id) => ({ id, n: g.log.filter((l) => { const top = majority(l.count); return top && l.answers[id] && l.answers[id].mine !== top; }).length })).sort((x, y) => y.n - x.n)[0]!;
  if (g.options.showWho && contrary.n > 1) highlights.push(`${nameOf(g, contrary.id)} foi contra a maioria ${contrary.n} vezes.`);
  if (!predicts(g)) return { title: 'Nenhuma boa opção', reason: `${truth}, e todas ruins.`, winners: [], ranking: [], points: {}, highlights, truth, tone: 'festa' };
  return { ...byPoints(g, g.points, { title: (_, tie) => (tie ? 'Leem a mente da roda' : 'Lê a mente da roda'), reason: (n, b, tie) => `${n} ${tie ? 'acertaram' : 'acertou'} a maioria ${plural(b, 'vez', 'vezes')}.`, nobody: ['Ninguém se entende', 'Nenhum palpite acertou a maioria.'] }), highlights, truth };
}
