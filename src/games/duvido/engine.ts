/** Regras do Duvido!: apostas que só sobem, um desafio por vez e quem sobra por último. */
import { newClock, startClock } from '../../engine/clock';
import { pick, type Rng } from '../../engine/rng';
import type { Clock, Id } from '../../engine/types';
import { at, base, deckOf, idsOf, list, nameOf, NO_CARDS, ownCards, plural, poolOf, turnOrder, zero, type Card } from '../engine-kit';
import type { GameState, Setup } from '../types';
import type { DuvidoOptions } from './card';
import { CHALLENGES } from './content';

export interface Bid { by: Id; n: number }

export interface Duel {
  doubter: Id;
  challenged: Id;
  need: number;
  count: number;
  /** Resultado proposto; só vale depois de confirmado. */
  ok: boolean | null;
}

export interface DuelLog { question: string; doubter: Id; challenged: Id; need: number; count: number; ok: boolean; lost: Id; out: boolean }

export interface DuvidoState extends GameState<DuvidoOptions> {
  stage: 'apostas' | 'duvido' | 'desafio' | 'veredito' | 'resultado';
  /** Só quem continua no jogo, na ordem das vezes. */
  order: Id[];
  turn: number;
  lives: Record<Id, number>;
  deck: Pick<Card, 'id' | 'text'>[];
  at: number;
  bids: Bid[];
  duel: Duel | null;
  clock: Clock | null;
  log: DuelLog[];
}

const ask = (c: Card) => (c.pack === 'proprios' ? `Até quanto você vai citando ${c.text}?` : c.text);
const pool = (s: Pick<Setup<DuvidoOptions>, 'options' | 'custom' | 'adult'>) => poolOf<Card>([...CHALLENGES, ...ownCards(s.custom)], s.options, s.adult);

export const problem = (s: Pick<Setup<DuvidoOptions>, 'options' | 'custom' | 'adult'>) => (pool(s).length ? null : NO_CARDS);

export function create(s: Setup<DuvidoOptions>): DuvidoState {
  const { options: o, rng } = s;
  // Cada confronto gasta uma vida: este é o máximo de perguntas, com folga para trocas.
  const most = s.players.length * o.lives + 20;
  const deck = deckOf(rng, pool(s), s.recent, most).map((c) => ({ id: c.id, text: ask(c) }));
  if (!deck.length) throw new Error(NO_CARDS);
  const ids = s.players.map((p) => p.id);
  return { ...base('duvido', s, 'apostas'), stage: 'apostas', order: turnOrder(rng, ids, o.shuffleOrder), turn: 0, lives: zero(ids, o.lives), deck, at: 0, bids: [], duel: null, clock: newClock(o.decide), log: [], used: [deck[0]!.id] };
}

export const question = (g: DuvidoState) => g.deck[g.at % g.deck.length]!.text;
export const current = (g: DuvidoState): Id => g.order[g.turn]!;
export const lastBid = (g: DuvidoState): Bid | null => g.bids.at(-1) ?? null;

/** Menor aposta aceita agora. */
export const minBid = (g: DuvidoState) => (g.bids.length ? lastBid(g)!.n + g.options.step : g.options.cap ? Math.min(g.options.first, g.options.cap) : g.options.first);
export const canRaise = (g: DuvidoState) => g.options.cap === 0 || minBid(g) <= g.options.cap;
export const canBid = (g: DuvidoState, n: number) => Number.isInteger(n) && n >= minBid(g) && (g.options.cap === 0 || n <= g.options.cap) && n <= 999;

export function bid(g: DuvidoState, n: number): DuvidoState {
  at(g, 'apostas');
  if (!canBid(g, n)) throw new Error('Aposta inválida');
  return { ...g, bids: [...g.bids, { by: current(g), n }], turn: (g.turn + 1) % g.order.length, clock: newClock(g.options.decide) };
}

/** Pergunta que ninguém quer: só dá para trocar antes da primeira aposta. */
export function swap(g: DuvidoState): DuvidoState {
  at(g, 'apostas');
  if (g.bids.length) throw new Error('Já tem aposta na mesa');
  return openQuestion(g, g.at + 1, g.turn);
}

function openQuestion(g: DuvidoState, i: number, turn: number): DuvidoState {
  const card = g.deck[i % g.deck.length]!;
  return { ...g, stage: 'apostas', at: i, turn, bids: [], duel: null, clock: newClock(g.options.decide), used: g.used.includes(card.id) ? g.used : [...g.used, card.id] };
}

/** Quem está na vez duvida de quem apostou por último. Nunca de outra pessoa. */
export function doubt(g: DuvidoState): DuvidoState {
  at(g, 'apostas');
  const last = lastBid(g);
  if (!last) throw new Error('Ainda não há aposta para duvidar');
  return { ...g, stage: 'duvido', clock: null, duel: { doubter: current(g), challenged: last.by, need: last.n, count: 0, ok: null } };
}

/** Acabou o tempo de decidir: duvida, ou faz a menor aposta se for a primeira. */
export const timeout = (g: DuvidoState): DuvidoState => (at(g, 'apostas'), lastBid(g) ? doubt(g) : bid(g, minBid(g)));

export function go(g: DuvidoState, now: number): DuvidoState {
  at(g, 'duvido');
  return { ...g, stage: 'desafio', clock: startClock(newClock(g.options.time)!, now) };
}

/** Mais uma resposta válida, ou uma a menos. Chegou no número, venceu na hora. */
export function count(g: DuvidoState, delta: 1 | -1): DuvidoState {
  at(g, 'desafio');
  const d = g.duel!;
  const n = Math.max(0, d.count + delta);
  if (n === d.count) return g;
  const duel = { ...d, count: n };
  return n >= d.need ? { ...g, duel: { ...duel, ok: true }, stage: 'veredito', clock: null } : { ...g, duel };
}

/** Fim do tempo, ou desistência. */
export const giveUp = (g: DuvidoState): DuvidoState => (at(g, 'desafio'), { ...g, stage: 'veredito', clock: null, duel: { ...g.duel!, ok: false } });

/** A roda discordou da contagem e decidiu junto. */
export const overrule = (g: DuvidoState, ok: boolean): DuvidoState => (at(g, 'veredito'), { ...g, duel: { ...g.duel!, ok } });

export const loserOf = (d: Duel): Id => (d.ok ? d.doubter : d.challenged);

/** Aplica o resultado: tira a vida, elimina se for o caso e abre a próxima pergunta. */
export function settle(g: DuvidoState, rng: Rng): DuvidoState {
  at(g, 'veredito');
  const d = g.duel!;
  const lost = loserOf(d);
  const left = g.lives[lost]! - 1;
  const lives = { ...g.lives, [lost]: left };
  const out = left <= 0;
  const spot = g.order.indexOf(lost);
  const order = out ? g.order.filter((id) => id !== lost) : g.order;
  const log = [...g.log, { question: question(g), doubter: d.doubter, challenged: d.challenged, need: d.need, count: d.count, ok: d.ok === true, lost, out }];
  const next = { ...g, lives, order, log };
  if (order.length === 1) return finish(next);
  const after = out ? spot % order.length : (spot + 1) % order.length;
  const turn = g.options.opener === 'sorteio' ? order.indexOf(pick(rng, order)) : g.options.opener === 'perdeu' && !out ? spot : after;
  return openQuestion(next, g.at + 1, turn);
}

const wonDuels = (g: DuvidoState, id: Id) => g.log.filter((l) => l.lost !== id && (l.doubter === id || l.challenged === id)).length;

function finish(g: DuvidoState): DuvidoState {
  const winner = g.order[0]!;
  const outs = g.log.filter((l) => l.out).map((l) => l.lost).reverse();
  const points = zero(idsOf(g));
  if (g.options.scoring) for (const id of idsOf(g)) points[id] = wonDuels(g, id) + (id === winner ? 3 : 0);
  const highlights: string[] = [];
  const boldest = [...g.log].filter((l) => l.ok).sort((a, b) => b.need - a.need)[0];
  if (boldest) highlights.push(`${nameOf(g, boldest.challenged)} prometeu ${boldest.need} e cumpriu.`);
  const liar = [...g.log].filter((l) => !l.ok).sort((a, b) => b.need - b.count - (a.need - a.count))[0];
  if (liar) highlights.push(`${nameOf(g, liar.challenged)} prometeu ${liar.need} e parou em ${liar.count}.`);
  const doubts = idsOf(g).map((id) => ({ id, n: g.log.filter((l) => l.doubter === id && !l.ok).length })).sort((a, b) => b.n - a.n)[0]!;
  if (doubts.n > 1) highlights.push(`${nameOf(g, doubts.id)} duvidou certo ${doubts.n} vezes.`);
  return {
    ...g, stage: 'resultado', clock: null, duel: null, bids: [],
    outcome: {
      title: 'Ninguém mais duvida', reason: `${nameOf(g, winner)} sobrou por último, depois de ${plural(g.log.length, 'desafio', 'desafios')}.`,
      winners: [winner], ranking: [[winner], ...outs.map((id) => [id])], points, highlights, truth: `${list([nameOf(g, winner)])} sobrou`, tone: 'vitoria',
    },
  };
}
