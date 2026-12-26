import { newClock, startClock } from '../../engine/clock';
import type { Clock, Id } from '../../engine/types';
import { at, base, byPoints, deckOf, idsOf, nameOf, NO_CARDS, OWN, plural, poolOf, turnOrder, zero, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import type { QuemSouOptions } from './card';
import { IDENTITIES } from './content';

type Slim = Pick<Card, 'id' | 'text'>;

/** Situação de cada um no estilo de perguntas. */
export interface Quest { who: Slim; asked: number; wrong: number; done: null | 'acertou' | 'desistiu' }

export interface QuemSouState extends GameState<QuemSouOptions> {
  /** vez: entregar o celular. jogo: valendo. fimVez: o que saiu nesta vez (só contra o relógio). */
  stage: 'vez' | 'jogo' | 'fimVez' | 'resultado';
  order: Id[];
  turn: number;
  lap: number;
  deck: Slim[];
  card: number;
  clock: Clock | null;
  /** Desta vez: o que acertou e o que pulou. */
  hits: string[];
  skipped: string[];
  points: Record<Id, number>;
  quests: Record<Id, Quest>;
  log: { who: Id; text: string; ok: boolean }[];
}

type Pre = Pick<Setup<QuemSouOptions>, 'options' | 'custom' | 'adult' | 'players'>;
const roda = (s: Pre): Card[] => s.players.map((p) => ({ id: `quemsou/roda/${p.id}`, pack: 'roda', text: p.name, level: 'livre' }));
const pool = (s: Pre) => poolOf<Card>([...IDENTITIES, ...roda(s), ...OWN(s.custom)], s.options, s.adult);

export const problem = (s: Pre) => (pool(s).length < s.players.length ? 'São poucas identidades para essa roda. Marque mais categorias.' : null);

export function create(s: Setup<QuemSouOptions>): QuemSouState {
  if (problem(s)) throw new Error(NO_CARDS);
  const { options: o, rng } = s;
  const ids = s.players.map((p) => p.id);
  const testa = o.style === 'testa';
  const order = turnOrder(rng, ids, o.shuffleOrder);
  // Contra o relógio ninguém passa de uma identidade a cada dois segundos.
  const deck = deckOf(rng, pool(s), s.recent, testa ? Math.min(600, ids.length * o.laps * Math.ceil(o.time / 2)) : ids.length * 3).map(({ id, text }) => ({ id, text }));
  const quests: Record<Id, Quest> = {};
  let card = 0;
  if (!testa) {
    const names = order.map((id) => nameOf(s, id));
    // Ninguém recebe a si mesmo quando entram pessoas da roda: troca com outra carta qualquer.
    names.forEach((me, i) => {
      const other = deck[i]!.text === me ? deck.findIndex((c, k) => c.text !== me && names[k] !== me) : -1;
      if (other >= 0) [deck[i], deck[other]] = [deck[other]!, deck[i]!];
    });
    for (const id of order) quests[id] = { who: deck[card++]!, asked: 0, wrong: 0, done: null };
  }
  return {
    ...base('quemsou', s, 'vez'), stage: 'vez', order, turn: 0, lap: 1, deck, card, clock: null, hits: [], skipped: [], points: zero(ids), quests, log: [],
    used: testa ? [] : Object.values(quests).map((q) => q.who.id),
  };
}

export const current = (g: QuemSouState): Id => g.order[g.turn]!;

/** Contra o relógio, evita que a pessoa receba o próprio nome. */
function skipSelf(g: QuemSouState): QuemSouState {
  const me = nameOf(g, current(g));
  let card = g.card;
  for (let i = 0; i < g.deck.length && g.deck[card % g.deck.length]!.text === me; i++) card++;
  return { ...g, card };
}
const mark = (g: QuemSouState): QuemSouState => {
  const { id } = shown(g);
  return g.used.includes(id) ? g : { ...g, used: [...g.used, id] };
};

/** O que a roda vê agora. */
export const shown = (g: QuemSouState): Slim => (g.options.style === 'testa' ? g.deck[g.card % g.deck.length]! : g.quests[current(g)]!.who);

export function go(g: QuemSouState, now: number): QuemSouState {
  at(g, 'vez');
  if (g.options.style === 'perguntas') return { ...g, stage: 'jogo' };
  return mark(skipSelf({ ...g, stage: 'jogo', hits: [], skipped: [], clock: startClock(newClock(g.options.time)!, now) }));
}

// ── Contra o relógio ────────────────────────────────────────────────────────

export const canSkip = (g: QuemSouState) => g.options.skips === 0 || g.skipped.length < g.options.skips;

export function hit(g: QuemSouState): QuemSouState {
  at(g, 'jogo');
  const text = shown(g).text;
  return mark(skipSelf({ ...g, card: g.card + 1, hits: [...g.hits, text], points: { ...g.points, [current(g)]: g.points[current(g)]! + 1 }, log: [...g.log, { who: current(g), text, ok: true }] }));
}

export function skip(g: QuemSouState): QuemSouState {
  at(g, 'jogo');
  if (!canSkip(g)) return g;
  const text = shown(g).text;
  return mark(skipSelf({ ...g, card: g.card + 1, skipped: [...g.skipped, text], log: [...g.log, { who: current(g), text, ok: false }] }));
}

export const timeUp = (g: QuemSouState): QuemSouState => (at(g, 'jogo'), { ...g, stage: 'fimVez', clock: null, card: g.card + 1 });

export function nextPlayer(g: QuemSouState): QuemSouState {
  at(g, 'fimVez');
  if (g.turn + 1 < g.order.length) return { ...g, stage: 'vez', turn: g.turn + 1 };
  if (g.lap < g.options.laps) return { ...g, stage: 'vez', turn: 0, lap: g.lap + 1 };
  return finish(g);
}

// ── Só perguntas ────────────────────────────────────────────────────────────

export const left = (g: QuemSouState) => (g.options.limit ? g.options.limit - g.quests[current(g)]!.asked : null);

/** Uma pergunta respondida pela roda. */
export function asked(g: QuemSouState, yes: boolean): QuemSouState {
  at(g, 'jogo');
  const id = current(g);
  const q = g.quests[id]!;
  if (g.options.limit && q.asked >= g.options.limit) throw new Error('Acabaram as perguntas');
  const next = { ...g, quests: { ...g.quests, [id]: { ...q, asked: q.asked + 1 } } };
  const pass = g.options.pass === 'sempre' || (g.options.pass === 'nao' && !yes);
  // Sem pergunta sobrando, resta só o palpite: a vez não passa.
  return pass && left(next) !== 0 ? advance(next) : next;
}

/** Palpite, julgado pela roda. */
export function tried(g: QuemSouState, right: boolean): QuemSouState {
  at(g, 'jogo');
  const id = current(g);
  const q = g.quests[id]!;
  if (right) return advance({ ...g, points: { ...g.points, [id]: Math.max(1, 21 - q.asked - q.wrong) }, quests: { ...g.quests, [id]: { ...q, done: 'acertou' } } });
  const wrong = q.wrong + 1;
  const out = (g.options.tries > 0 && wrong >= g.options.tries) || left(g) === 0;
  const next: QuemSouState = { ...g, quests: { ...g.quests, [id]: { ...q, wrong, done: out ? 'desistiu' : null } } };
  return out || g.options.pass !== 'fim' ? advance(next) : next;
}

export const surrender = (g: QuemSouState): QuemSouState => (at(g, 'jogo'), advance({ ...g, quests: { ...g.quests, [current(g)]: { ...g.quests[current(g)]!, done: 'desistiu' } } }));

/** Próxima pessoa que ainda não descobriu. */
function advance(g: QuemSouState): QuemSouState {
  const n = g.order.length;
  for (let i = 1; i <= n; i++) {
    const turn = (g.turn + i) % n;
    if (g.quests[g.order[turn]!]!.done === null) return { ...g, stage: 'vez', turn, lap: g.lap + (turn <= g.turn ? 1 : 0) };
  }
  return finish(g);
}

const finish = (g: QuemSouState): QuemSouState => ({ ...g, stage: 'resultado', clock: null, outcome: outcome(g) });

function outcome(g: QuemSouState): GameOutcome {
  const highlights: string[] = [];
  if (g.options.style === 'testa') {
    const total = g.log.filter((l) => l.ok).length;
    const skips = g.log.filter((l) => !l.ok);
    if (skips.length) highlights.push(`Ninguém se entendeu com ${skips.at(-1)!.text}.`);
    return { ...byPoints(g, g.points, { title: (_, tie) => (tie ? 'Pegam tudo no ar' : 'Pega tudo no ar'), reason: (n, b, tie) => `${n} ${tie ? 'descobriram' : 'descobriu'} ${plural(b, 'identidade', 'identidades')}.`, nobody: ['Que dicas eram essas?', 'Ninguém descobriu nada.'] }), highlights, truth: plural(total, 'identidade descoberta', 'identidades descobertas') };
  }
  const solved = idsOf(g).filter((id) => g.quests[id]!.done === 'acertou');
  const quick = [...solved].sort((a, b) => g.quests[a]!.asked - g.quests[b]!.asked)[0];
  if (quick) highlights.push(`${nameOf(g, quick)} descobriu com ${plural(g.quests[quick]!.asked, 'pergunta', 'perguntas')}.`);
  return { ...byPoints(g, g.points, { title: (_, tie) => (tie ? 'Se acharam' : 'Se achou'), reason: (n, _, tie) => (tie ? `${n} empataram no número de perguntas.` : `${n} precisou de menos perguntas para saber quem era.`), nobody: ['Crise de identidade', 'Ninguém descobriu quem era.'] }), highlights, truth: `${solved.length} de ${g.players.length} se descobriram` };
}
