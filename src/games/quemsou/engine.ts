import { newClock, startClock } from '../../engine/clock';
import type { Clock, Id } from '../../engine/types';
import { at, base, byPoints, deckOf, idsOf, nameOf, NO_CARDS, OWN, plural, poolOf, turnOrder, zero, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import type { QuemSouOptions } from './card';
import { IDENTITIES } from './content';

type Slim = Pick<Card, 'id' | 'text'>;

/** Com um nome por pessoa: quem é e quanto tempo já usou, somando as voltas. */
export interface Quest { who: Slim; ms: number; done: null | 'acertou' | 'desistiu' }

/** Nome que passou pela tela contra o relógio. `open`: ainda estava lá quando o tempo acabou. */
export interface Shown { who: Id; text: string; ok: boolean; open?: true }

export interface QuemSouState extends GameState<QuemSouOptions> {
  /** vez: só antes da primeira pessoa. jogo: valendo. fimVez: como foi, e de quem é a próxima vez. */
  stage: 'vez' | 'jogo' | 'fimVez' | 'resultado';
  order: Id[];
  turn: number;
  lap: number;
  deck: Slim[];
  card: number;
  clock: Clock | null;
  /** Quando esta vez começou, para medir quem descobre mais rápido. */
  startedAt: number | null;
  points: Record<Id, number>;
  quests: Record<Id, Quest>;
  log: Shown[];
  /** Quantas do fim do `log` são desta vez. */
  seen: number;
}

type Pre = Pick<Setup<QuemSouOptions>, 'options' | 'custom' | 'adult' | 'players'>;
const roda = (s: Pre): Card[] => s.players.map((p) => ({ id: `quemsou/roda/${p.id}`, pack: 'roda', text: p.name, level: 'livre' }));
const pool = (s: Pre) => poolOf<Card>([...IDENTITIES, ...roda(s), ...OWN(s.custom)], s.options, s.adult);

export const problem = (s: Pre) => (pool(s).length < s.players.length ? 'São poucas identidades para essa roda. Marque mais categorias.' : null);

export function create(s: Setup<QuemSouOptions>): QuemSouState {
  if (problem(s)) throw new Error(NO_CARDS);
  const { options: o, rng } = s;
  const ids = s.players.map((p) => p.id);
  const race = o.style === 'testa';
  const order = turnOrder(rng, ids, o.shuffleOrder);
  // Contra o relógio ninguém passa de uma identidade a cada dois segundos.
  const deck = deckOf(rng, pool(s), s.recent, race ? Math.min(600, ids.length * o.laps * Math.ceil(o.time / 2)) : ids.length * 3).map(({ id, text }) => ({ id, text }));
  const quests: Record<Id, Quest> = {};
  let card = 0;
  if (!race) {
    const names = order.map((id) => nameOf(s, id));
    // Ninguém recebe a si mesmo quando entram pessoas da roda: troca com outra carta qualquer.
    names.forEach((me, i) => {
      const other = deck[i]!.text === me ? deck.findIndex((c, k) => c.text !== me && names[k] !== me) : -1;
      if (other >= 0) [deck[i], deck[other]] = [deck[other]!, deck[i]!];
    });
    for (const id of order) quests[id] = { who: deck[card++]!, ms: 0, done: null };
  }
  return {
    ...base('quemsou', s, 'vez'), stage: 'vez', order, turn: 0, lap: 1, deck, card, clock: null, startedAt: null, points: zero(ids), quests, log: [], seen: 0,
    used: race ? [] : Object.values(quests).map((q) => q.who.id),
  };
}

export const isRace = (g: QuemSouState) => g.options.style === 'testa';
export const current = (g: QuemSouState): Id => g.order[g.turn]!;

/** A vez que vem depois desta, ou `null` quando a partida acaba aqui. */
function following(g: QuemSouState): { turn: number; lap: number } | null {
  const n = g.order.length;
  if (isRace(g)) return g.turn + 1 < n ? { turn: g.turn + 1, lap: g.lap } : g.lap < g.options.laps ? { turn: 0, lap: g.lap + 1 } : null;
  for (let i = 1; i <= n; i++) {
    const turn = (g.turn + i) % n;
    if (g.quests[g.order[turn]!]!.done === null) return { turn, lap: 1 };
  }
  return null;
}
export const nextUp = (g: QuemSouState): Id | null => { const f = following(g); return f && g.order[f.turn]!; };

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
export const shown = (g: QuemSouState): Slim => (isRace(g) ? g.deck[g.card % g.deck.length]! : g.quests[current(g)]!.who);

/** O que sobra do tempo de quem já jogou em outra volta. */
const rest = (g: QuemSouState, id: Id): Clock => ({ total: g.options.cap * 1000, endsAt: null, left: Math.max(1000, g.options.cap * 1000 - g.quests[id]!.ms) });

/** Começa a vez: a da primeira pessoa ou, no fim de uma vez, a da próxima. */
export function go(g: QuemSouState, now: number): QuemSouState {
  at(g, 'vez', 'fimVez');
  const f = g.stage === 'vez' ? { turn: g.turn, lap: g.lap } : following(g);
  if (!f) throw new Error('Não falta ninguém');
  const clock = isRace(g) ? newClock(g.options.time) : g.options.cap ? rest(g, g.order[f.turn]!) : null;
  const next: QuemSouState = { ...g, ...f, stage: 'jogo', seen: 0, startedAt: now, clock: clock && startClock(clock, now) };
  return isRace(g) ? mark(skipSelf(next)) : next;
}

export function close(g: QuemSouState): QuemSouState {
  at(g, 'fimVez');
  if (following(g)) throw new Error('Ainda falta gente');
  return finish(g);
}

// ── Contra o relógio ────────────────────────────────────────────────────────

/** O que passou pela tela nesta vez. */
export const thisTurn = (g: QuemSouState) => g.log.slice(g.log.length - g.seen);
export const hits = (g: QuemSouState) => thisTurn(g).filter((l) => l.ok).length;
export const canSkip = (g: QuemSouState) => g.options.skips === 0 || thisTurn(g).filter((l) => !l.ok).length < g.options.skips;

const add = (g: QuemSouState, id: Id, n: number) => ({ ...g.points, [id]: g.points[id]! + n });
const note = (g: QuemSouState, ok: boolean): QuemSouState => ({ ...g, card: g.card + 1, seen: g.seen + 1, log: [...g.log, { who: current(g), text: shown(g).text, ok }] });

export function hit(g: QuemSouState): QuemSouState {
  at(g, 'jogo');
  return mark(skipSelf({ ...note(g, true), points: add(g, current(g), 1) }));
}

/** Outro nome, na mesma vez. O relógio não para. */
export function skip(g: QuemSouState): QuemSouState {
  at(g, 'jogo');
  return canSkip(g) ? mark(skipSelf(note(g, false))) : g;
}

// ── Uma por pessoa ──────────────────────────────────────────────────────────

/** Encerra a vez somando o tempo dela ao que a pessoa já tinha usado. */
function stop(g: QuemSouState, done: Quest['done'], now: number): QuemSouState {
  at(g, 'jogo');
  const id = current(g);
  const q = g.quests[id]!;
  const ms = q.ms + Math.max(1000, now - (g.startedAt ?? now));
  return { ...g, stage: 'fimVez', clock: null, startedAt: null, quests: { ...g.quests, [id]: { ...q, ms: g.clock ? Math.min(g.clock.total, ms) : ms, done } } };
}
/** Descobriu ou desistiu: não joga mais. */
export const settle = (g: QuemSouState, ok: boolean, now: number) => stop(g, ok ? 'acertou' : 'desistiu', now);

/** Tem mais alguém procurando o próprio nome. */
export const canPass = (g: QuemSouState) => g.order.some((id) => id !== current(g) && g.quests[id]?.done === null);
/** Ouviu um não: o celular segue, e o nome espera a próxima volta. */
export const pass = (g: QuemSouState, now: number): QuemSouState => (canPass(g) ? stop(g, null, now) : g);
/** A última vez acabou sem descobrir nem desistir. O nome continua em segredo. */
export const passed = (g: QuemSouState) => g.stage === 'fimVez' && g.quests[current(g)]?.done === null;

// ── Fim da vez ──────────────────────────────────────────────────────────────

export function timeUp(g: QuemSouState, now: number): QuemSouState {
  at(g, 'jogo');
  if (!isRace(g)) return settle(g, false, now);
  const last: Shown = { who: current(g), text: shown(g).text, ok: false, open: true };
  return { ...g, stage: 'fimVez', clock: null, startedAt: null, card: g.card + 1, seen: g.seen + 1, log: [...g.log, last] };
}

/** Corrige uma marcação errada, ou aceita a resposta que saiu junto com o apito. */
export function fix(g: QuemSouState, i = 0): QuemSouState {
  at(g, 'fimVez');
  const id = current(g);
  if (!isRace(g)) {
    const q = g.quests[id]!;
    if (q.done === null) throw new Error('Essa pessoa ainda está jogando');
    return { ...g, quests: { ...g.quests, [id]: { ...q, done: q.done === 'acertou' ? 'desistiu' : 'acertou' } } };
  }
  const k = g.log.length - g.seen + i;
  const was = g.log[k];
  if (!was || i < 0) throw new Error('Essa não é desta vez');
  return { ...g, points: add(g, id, was.ok ? -1 : 1), log: g.log.map((l, j) => (j === k ? { ...l, ok: !l.ok } : l)) };
}

const secs = (ms: number) => Math.max(1, Math.round(ms / 1000));
export function howLong(ms: number): string {
  const s = secs(ms);
  if (s < 60) return plural(s, 'segundo', 'segundos');
  return `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
}

function finish(g: QuemSouState): QuemSouState {
  if (isRace(g)) return { ...g, stage: 'resultado', outcome: raceEnd(g) };
  // Cada um leva um ponto por pessoa que não foi mais rápida, contando consigo.
  const solved = idsOf(g).filter((id) => g.quests[id]!.done === 'acertou');
  const points = zero(idsOf(g));
  for (const id of solved) points[id] = solved.filter((x) => secs(g.quests[x]!.ms) >= secs(g.quests[id]!.ms)).length;
  return { ...g, stage: 'resultado', points, outcome: soloEnd({ ...g, points }, solved) };
}

function raceEnd(g: QuemSouState): GameOutcome {
  const total = g.log.filter((l) => l.ok).length;
  const skipped = g.log.filter((l) => !l.ok && !l.open).at(-1);
  return {
    ...byPoints(g, g.points, { title: (_, tie) => (tie ? 'Pegam tudo no ar' : 'Pega tudo no ar'), reason: (n, b, tie) => `${n} ${tie ? 'descobriram' : 'descobriu'} ${plural(b, 'identidade', 'identidades')}${tie ? ' cada' : ''}.`, nobody: ['Que dicas eram essas?', 'Ninguém descobriu nada.'] }),
    highlights: skipped ? [`Ninguém se entendeu com ${skipped.text}.`] : [], truth: plural(total, 'identidade descoberta', 'identidades descobertas'),
  };
}

function soloEnd(g: QuemSouState, solved: Id[]): GameOutcome {
  const highlights: string[] = [];
  const time = (id: Id) => g.quests[id]!.ms;
  const slow = [...solved].sort((a, b) => time(b) - time(a))[0];
  const best = Math.max(0, ...Object.values(g.points));
  if (slow && g.points[slow]! < best) highlights.push(`${nameOf(g, slow)} precisou de ${howLong(time(slow))}.`);
  const lost = idsOf(g).find((id) => g.quests[id]!.done !== 'acertou');
  if (lost && solved.length) highlights.push(`${nameOf(g, lost)} não se reconheceu em ${g.quests[lost]!.who.text}.`);
  const first = solved.find((id) => g.points[id] === best);
  return {
    ...byPoints(g, g.points, { title: (_, tie) => (tie ? 'Se acharam' : 'Se achou'), reason: (n, _, tie) => `${n} ${tie ? 'descobriram' : 'descobriu'} em ${howLong(time(first!))}.`, nobody: ['Crise de identidade', 'Ninguém descobriu quem era.'] }),
    highlights, truth: `${solved.length} de ${g.players.length} se descobriram`,
  };
}
