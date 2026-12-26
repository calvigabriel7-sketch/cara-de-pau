import { newClock, startClock } from '../../engine/clock';
import { shuffle } from '../../engine/rng';
import type { Clock, Id, Secret } from '../../engine/types';
import { at, base, byPoints, deckOf, idsOf, nameOf, OWN, plural, poolOf, zero, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import type { ProibidaOptions } from './card';
import { FORBIDDEN } from './content';

type Slim = Pick<Card, 'id' | 'text'>;

export interface ProibidaState extends GameState<ProibidaOptions> {
  stage: 'segredo' | 'jogo' | 'resultado';
  revealIndex: number;
  /** Roda da caçada, só com quem está no jogo: cada um caça o seguinte. */
  ring: Id[];
  /** Palavras que cada um não pode dizer. */
  banned: Record<Id, Slim[]>;
  lives: Record<Id, number>;
  deck: Slim[];
  card: number;
  clock: Clock | null;
  /** Quem precisa olhar de novo, porque a presa ou a palavra mudou. */
  stale: Id[];
  log: { hunter: Id; victim: Id; word: string; ok: boolean; out: boolean }[];
}

type Pre = Pick<Setup<ProibidaOptions>, 'options' | 'custom' | 'adult' | 'players'>;
const pool = (s: Pre) => poolOf<Card>([...FORBIDDEN, ...OWN(s.custom)], s.options, s.adult);
export const problem = (s: Pre) => (pool(s).length < s.players.length * s.options.words + 5 ? 'São poucas palavras para essa roda. Marque mais categorias.' : null);

/** Sem tempo, alguém precisa sair para o jogo terminar. */
export const eliminates = (o: ProibidaOptions) => o.elimination || o.time === 0;

export function create(s: Setup<ProibidaOptions>): ProibidaState {
  const no = problem(s);
  if (no) throw new Error(no);
  const { options: o, rng } = s;
  const ids = s.players.map((p) => p.id);
  const deck = deckOf(rng, pool(s), s.recent, 400).map(({ id, text }) => ({ id, text }));
  let card = 0;
  const banned = Object.fromEntries(ids.map((id) => [id, deck.slice(card, (card += o.words))]));
  return { ...base('proibida', s, 'segredo'), stage: 'segredo', revealIndex: 0, ring: shuffle(rng, ids), banned, lives: zero(ids, eliminates(o) ? o.lives : 1), deck, card, clock: null, stale: [], log: [], used: deck.slice(0, card).map((c) => c.id) };
}

export const alive = (g: ProibidaState) => g.players.filter((p) => g.lives[p.id]! > 0);
export const preyOf = (g: ProibidaState, id: Id): Id => (g.options.style === 'propria' ? id : g.ring[(g.ring.indexOf(id) + 1) % g.ring.length]!);
export const hunterOf = (g: ProibidaState, id: Id): Id => g.ring[(g.ring.indexOf(id) - 1 + g.ring.length) % g.ring.length]!;

/** O que a pessoa lê no folheto. */
export function secretOf(g: ProibidaState, id: Id): Secret {
  const prey = preyOf(g, id);
  const words = g.banned[prey]!.map((w) => w.text).join(', ');
  return prey === id
    ? { role: '', kicker: 'Você não pode dizer', main: words, note: 'Nem no meio de outra frase. Se escapar e alguém perceber, você perde uma vida.' }
    : { role: '', kicker: `Faça ${nameOf(g, prey)} dizer`, main: words, note: 'Puxe assunto sem dar na cara. Alguém também está atrás de você.' };
}

export function seen(g: ProibidaState, now: number): ProibidaState {
  at(g, 'segredo');
  if (g.revealIndex + 1 < g.players.length) return { ...g, revealIndex: g.revealIndex + 1 };
  const clock = newClock(g.options.time);
  return { ...g, stage: 'jogo', revealIndex: g.players.length, clock: clock && startClock(clock, now) };
}

/** A pessoa já olhou o que mudou para ela. */
export const checked = (g: ProibidaState, id: Id): ProibidaState => ({ ...g, stale: g.stale.filter((x) => x !== id) });

/**
 * Alguém gritou "Peguei!". Com `ok`, a roda confirmou. De um jeito ou de outro a palavra
 * apareceu na tela, então ela é trocada.
 */
export function caught(g: ProibidaState, hunter: Id, victim: Id, word: string, ok: boolean): ProibidaState {
  at(g, 'jogo');
  if (hunter === victim) throw new Error('Ninguém pega a si mesmo');
  if (g.lives[hunter]! <= 0 || g.lives[victim]! <= 0) throw new Error('Essa pessoa já saiu');
  if (g.options.style === 'cacada' && preyOf(g, hunter) !== victim) throw new Error('Essa não é a presa');
  if (!g.banned[victim]!.some((w) => w.text === word)) throw new Error('Essa não é a palavra');
  const lives = { ...g.lives };
  if (ok && eliminates(g.options)) lives[victim]!--;
  const out = lives[victim]! <= 0;
  // A palavra nova não pode ser a de mais ninguém, nem a que acabou de aparecer.
  const busy = new Set(Object.values(g.banned).flatMap((ws) => ws.map((w) => w.text)));
  let card = g.card;
  while (busy.has(g.deck[card % g.deck.length]!.text)) card++;
  const fresh = g.deck[card % g.deck.length]!;
  const next: ProibidaState = {
    ...g, lives, card: card + 1, ring: out ? g.ring.filter((id) => id !== victim) : g.ring,
    banned: { ...g.banned, [victim]: g.banned[victim]!.map((w) => (w.text === word ? fresh : w)) },
    used: g.used.includes(fresh.id) ? g.used : [...g.used, fresh.id],
    log: [...g.log, { hunter, victim, word, ok, out }],
  };
  // Na caçada quem relê é o caçador (nova palavra ou presa herdada); senão, a própria pessoa.
  const reader = g.options.style === 'propria' ? victim : hunter;
  const stale = [...new Set([...g.stale.filter((id) => id !== victim || !out), ...(g.options.style === 'propria' && out ? [] : [reader])])];
  return alive(next).length <= 1 ? finish(next) : { ...next, stale };
}

export const finish = (g: ProibidaState): ProibidaState => (at(g, 'jogo'), { ...g, stage: 'resultado', clock: null, stale: [], outcome: outcome(g) });

export const catches = (g: ProibidaState, id: Id) => g.log.filter((l) => l.ok && l.hunter === id).length;

function outcome(g: ProibidaState): GameOutcome {
  const ids = idsOf(g);
  const rules = eliminates(g.options);
  const points = Object.fromEntries(ids.map((id) => [id, catches(g, id) * 2 + (rules ? Math.max(0, g.lives[id]!) : 0)]));
  const good = g.log.filter((l) => l.ok);
  const highlights: string[] = good.slice(-3).map((l) => `${nameOf(g, l.hunter)} fez ${nameOf(g, l.victim)} dizer "${l.word}".`);
  if (g.options.style === 'propria') highlights.splice(0, highlights.length, ...good.slice(-3).map((l) => `${nameOf(g, l.victim)} deixou escapar "${l.word}".`));
  const truth = plural(good.length, 'palavra escapou', 'palavras escaparam');
  const left = alive(g);
  if (left.length === 1) {
    const winner = left[0]!.id;
    const outs = g.log.filter((l) => l.out).map((l) => l.victim).reverse();
    return { title: 'Boca fechada', reason: `${nameOf(g, winner)} foi quem sobrou de pé.`, winners: [winner], ranking: [[winner], ...outs.map((id) => [id])], points, highlights, truth, tone: 'vitoria' };
  }
  if (!good.length) return { title: 'Ninguém escorregou', reason: 'O tempo acabou e nenhuma palavra escapou.', winners: [], ranking: [], points: {}, highlights, truth, tone: 'queda' };
  return { ...byPoints(g, points, { title: () => 'Acabou o tempo', reason: (n, b, tie) => `${n} ${tie ? 'terminaram' : 'terminou'} na frente, com ${plural(b, 'ponto', 'pontos')}.`, nobody: ['Ninguém escorregou', ''] }), highlights, truth };
}
