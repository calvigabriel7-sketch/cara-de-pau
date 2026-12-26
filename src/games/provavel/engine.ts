import type { Rng } from '../../engine/rng';
import type { Id } from '../../engine/types';
import { at, base, deckOf, idsOf, list, nameOf, NO_CARDS, OWN, places, plural, poolOf, withNames, zero, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import { PACKS, type ProvavelOptions } from './card';
import { SITUATIONS } from './content';

export interface ProvavelState extends GameState<ProvavelOptions> {
  stage: 'pergunta' | 'voto' | 'mostra' | 'resultado';
  deck: Pick<Card, 'id' | 'text'>[];
  at: number;
  /** Votos secretos da situação atual, na ordem da roda. */
  votes: Record<Id, Id>;
  fame: Record<Id, number>;
  log: { text: string; picked: Id[]; counts: Record<Id, number> }[];
}

const REACH = { leve: ['facil'], medio: ['facil', 'medio'], tudo: ['facil', 'medio', 'dificil'] };
type Pre = Pick<Setup<ProvavelOptions>, 'options' | 'custom' | 'adult'>;
const pool = (s: Pre) =>
  poolOf([...SITUATIONS, ...OWN(s.custom)], { packs: s.options.packs }, s.adult, PACKS.filter((p) => p.adult).map((p) => p.id))
    .filter((c) => (c.level === 'livre' || REACH[s.options.heat].includes(c.level)) && (s.options.names || !c.text.includes('{nome}')));

export const problem = (s: Pre) => (pool(s).length ? null : NO_CARDS);

const phrase = (rng: Rng, text: string, s: Setup<ProvavelOptions>) => `Quem é mais provável de ${withNames(rng, text.replace(/^quem é mais provável de\s+/i, '').replace(/\?$/, ''), s.players)}?`;

export function create(s: Setup<ProvavelOptions>): ProvavelState {
  const deck = deckOf(s.rng, pool(s), s.recent, s.options.rounds + 30).map((c) => ({ id: c.id, text: phrase(s.rng, c.text, s) }));
  if (!deck.length) throw new Error(NO_CARDS);
  return { ...base('provavel', s, 'pergunta'), stage: 'pergunta', deck, at: 0, votes: {}, fame: zero(s.players.map((p) => p.id)), log: [], used: [deck[0]!.id] };
}

export const total = (g: ProvavelState) => Math.min(g.options.rounds, g.deck.length);
export const voter = (g: ProvavelState) => g.players.find((p) => !(p.id in g.votes)) ?? null;

/** Outra situação no lugar desta. */
export function swap(g: ProvavelState): ProvavelState {
  at(g, 'pergunta');
  return g.at + 1 < g.deck.length ? show({ ...g, at: g.at + 1 }) : g;
}
const show = (g: ProvavelState): ProvavelState => ({ ...g, stage: 'pergunta', votes: {}, used: g.used.includes(g.deck[g.at]!.id) ? g.used : [...g.used, g.deck[g.at]!.id] });

export const openVote = (g: ProvavelState): ProvavelState => (at(g, 'pergunta'), { ...g, stage: 'voto', votes: {} });

/** Um voto secreto. Vale votar em si mesmo: tem gente que se conhece. */
export function cast(g: ProvavelState, by: Id, target: Id): ProvavelState {
  at(g, 'voto');
  if (voter(g)?.id !== by) throw new Error('Não é a vez dessa pessoa');
  nameOf(g, target);
  const next = { ...g, votes: { ...g.votes, [by]: target } };
  if (voter(next)) return next;
  const counts = zero(idsOf(g));
  for (const t of Object.values(next.votes)) counts[t]!++;
  return close(next, places(idsOf(g), (id) => counts[id]!)[0]!, counts);
}

/** Votação de dedo: a roda marca quem recebeu mais. Ninguém marcado = não deu maioria. */
export const point = (g: ProvavelState, picked: Id[]): ProvavelState => (at(g, 'voto'), picked.forEach((id) => nameOf(g, id)), close(g, picked, {}));

function close(g: ProvavelState, picked: Id[], counts: Record<Id, number>): ProvavelState {
  const fame = { ...g.fame };
  for (const id of picked) fame[id]!++;
  return { ...g, stage: 'mostra', fame, log: [...g.log, { text: g.deck[g.at]!.text, picked, counts }] };
}

export function next(g: ProvavelState): ProvavelState {
  at(g, 'mostra');
  return g.log.length >= total(g) || g.at + 1 >= g.deck.length ? finish(g) : show({ ...g, at: g.at + 1 });
}

export function finish(g: ProvavelState): ProvavelState {
  at(g, 'mostra', 'pergunta');
  return { ...g, stage: 'resultado', outcome: outcome(g) };
}

function outcome(g: ProvavelState): GameOutcome {
  const ids = idsOf(g);
  const top = places(ids, (id) => g.fame[id]!)[0]!;
  const best = g.fame[top[0]!]!;
  const truth = plural(g.log.length, 'situação', 'situações');
  const highlights: string[] = [];
  const sure = g.log.filter((l) => Object.keys(l.counts).length && Math.max(...Object.values(l.counts)) === ids.length).at(-1);
  if (sure) highlights.push(`A roda inteira votou em ${nameOf(g, sure.picked[0]!)}: "${sure.text}"`);
  const clean = ids.filter((id) => g.fame[id] === 0);
  if (best > 0 && clean.length === 1) highlights.push(`${nameOf(g, clean[0]!)} escapou de todas.`);
  if (!g.options.ranking || best === 0) return { title: 'Cada um com a sua fama', reason: `${truth} e muita injustiça.`, winners: [], ranking: [], points: {}, highlights, truth, tone: 'festa' };
  const names = list(top.map((id) => nameOf(g, id)));
  // Fama não é vitória: não vale ponto de campeonato.
  return { title: top.length > 1 ? 'Os suspeitos de sempre' : 'O suspeito de sempre', reason: `${names} ${top.length > 1 ? 'levaram a culpa' : 'levou a culpa'} ${plural(best, 'vez', 'vezes')}${top.length > 1 ? ' cada' : ''}.`, winners: [], ranking: [], points: g.fame, highlights, truth, tone: 'festa' };
}
