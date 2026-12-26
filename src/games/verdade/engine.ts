import { newClock } from '../../engine/clock';
import { pick, shuffle, type Rng } from '../../engine/rng';
import type { Clock, Id } from '../../engine/types';
import { at, base, byPoints, deckOf, idsOf, nameOf, NO_CARDS, OWN, plural, poolOf, zero, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import { PACKS, type VerdadeOptions } from './card';
import { DARES, TRUTHS } from './content';

export type Kind = 'verdade' | 'desafio';
type Slim = Pick<Card, 'id' | 'text'>;

export interface VerdadeState extends GameState<VerdadeOptions> {
  stage: 'vez' | 'carta' | 'resultado';
  order: Id[];
  turn: number;
  lap: number;
  decks: Record<Kind, Slim[]>;
  at: Record<Kind, number>;
  kind: Kind | null;
  /** Texto já com o nome de quem entrou na história. */
  text: string;
  clock: Clock | null;
  log: { who: Id; kind: Kind; text: string; done: boolean }[];
}

type Pre = Pick<Setup<VerdadeOptions>, 'options' | 'custom' | 'adult'>;
const pool = (s: Pre, kind: Kind) => poolOf([...(kind === 'verdade' ? TRUTHS : DARES), ...OWN(s.custom, kind)], { packs: s.options.packs }, s.adult, PACKS.filter((p) => p.adult).map((p) => p.id));
const kinds = (o: VerdadeOptions): Kind[] => (o.pick === 'verdade' || o.pick === 'desafio' ? [o.pick] : ['verdade', 'desafio']);

export function problem(s: Pre): string | null {
  const empty = kinds(s.options).find((k) => !pool(s, k).length);
  return empty ? `Não há ${empty === 'verdade' ? 'verdades' : 'desafios'} no nível marcado. Marque mais um.` : null;
}

export function create(s: Setup<VerdadeOptions>): VerdadeState {
  if (problem(s)) throw new Error(NO_CARDS);
  const ids = s.players.map((p) => p.id);
  const deck = (k: Kind) => deckOf(s.rng, pool(s, k), s.recent, 200).map(({ id, text }) => ({ id, text }));
  return {
    ...base('verdade', s, 'vez'), stage: 'vez', order: s.options.shuffleOrder ? shuffle(s.rng, ids) : ids, turn: 0, lap: 1,
    decks: { verdade: deck('verdade'), desafio: deck('desafio') }, at: { verdade: 0, desafio: 0 }, kind: null, text: '', clock: null, log: [],
  };
}

export const current = (g: VerdadeState): Id => g.order[g.turn]!;

/** Abre a carta do tipo pedido. No sorteio, `kind` vem vazio e o app decide. */
export function draw(g: VerdadeState, rng: Rng, kind: Kind | null = null): VerdadeState {
  at(g, 'vez');
  const k = g.options.pick === 'escolhe' ? kind : g.options.pick === 'sorteio' ? pick(rng, ['verdade', 'desafio'] as const) : g.options.pick;
  if (!k) throw new Error('Falta escolher');
  return open(g, k, rng);
}

function open(g: VerdadeState, kind: Kind, rng: Rng): VerdadeState {
  const deck = g.decks[kind];
  const card = deck[g.at[kind] % deck.length]!;
  const others = g.players.filter((p) => p.id !== current(g));
  return {
    ...g, stage: 'carta', kind, text: card.text.replaceAll('{outro}', pick(rng, others).name), at: { ...g.at, [kind]: g.at[kind] + 1 },
    clock: kind === 'desafio' ? newClock(g.options.timer) : null, used: g.used.includes(card.id) ? g.used : [...g.used, card.id],
  };
}

/** Outra carta do mesmo tipo, sem castigo. */
export const another = (g: VerdadeState, rng: Rng): VerdadeState => (at(g, 'carta'), open(g, g.kind!, rng));

/** Encerra a vez: cumpriu, ou preferiu passar. */
export function finishTurn(g: VerdadeState, done: boolean, rng: Rng): VerdadeState {
  at(g, 'carta');
  const next: VerdadeState = { ...g, stage: 'vez', clock: null, kind: null, text: '', log: [...g.log, { who: current(g), kind: g.kind!, text: g.text, done }] };
  if (g.turn + 1 < g.order.length) return { ...next, turn: g.turn + 1 };
  if (g.options.rounds > 0 && g.lap >= g.options.rounds) return end(next);
  let order = g.options.shuffleOrder ? shuffle(rng, g.order) : g.order;
  // Ninguém joga duas vezes seguidas na virada da volta.
  if (order[0] === current(g) && order.length > 1) order = [...order.slice(1), order[0]!];
  return { ...next, order, turn: 0, lap: g.lap + 1 };
}

export function end(g: VerdadeState): VerdadeState {
  at(g, 'vez');
  return { ...g, stage: 'resultado', outcome: outcome(g) };
}

function outcome(g: VerdadeState): GameOutcome {
  const points = zero(idsOf(g));
  for (const l of g.log) if (l.done) points[l.who]! += l.kind === 'desafio' ? 2 : 1;
  const count = (k: Kind) => g.log.filter((l) => l.done && l.kind === k).length;
  const highlights: string[] = [];
  const brave = idsOf(g).map((id) => ({ id, n: g.log.filter((l) => l.who === id && l.done && l.kind === 'desafio').length })).sort((a, b) => b.n - a.n)[0]!;
  if (brave.n > 1) highlights.push(`${nameOf(g, brave.id)} encarou ${brave.n} desafios.`);
  const shy = g.log.filter((l) => !l.done).length;
  if (shy) highlights.push(`${plural(shy, 'vez passada', 'vezes passadas')} sem castigo.`);
  const common = { highlights, truth: `${plural(count('verdade'), 'verdade', 'verdades')} e ${plural(count('desafio'), 'desafio', 'desafios')}` };
  if (!g.options.scoring) return { ...common, title: 'O que se disse aqui, fica aqui', reason: `${common.truth}.`, winners: [], ranking: [], points: {}, tone: 'festa' };
  return { ...common, ...byPoints(g, points, { title: (_, tie) => (tie ? 'Os sem medo' : 'Sem medo de nada'), reason: (n, b, tie) => `${n} ${tie ? 'fizeram' : 'fez'} ${plural(b, 'ponto', 'pontos')}.`, nobody: ['Ninguém arriscou', 'Todo mundo passou a vez.'] }) };
}
