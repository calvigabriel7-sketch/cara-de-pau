import { newClock, startClock } from '../../engine/clock';
import type { Clock, Id, Stroke } from '../../engine/types';
import { at, base, deckOf, NO_CARDS, OWN, plural, poolOf, turnOrder, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import type { TelefoneOptions } from './card';
import { SENTENCES } from './content';

/** Um elo da corrente. No falado só existe o último, com o texto que chegou. */
export type Link = { by: Id; kind: 'texto'; text: string } | { by: Id; kind: 'desenho'; strokes: Stroke[] };

export interface Chain { phrase: string; order: Id[]; links: Link[] }

export interface TelefoneState extends GameState<TelefoneOptions> {
  /** frase: só no falado, a primeira pessoa lê. elo: alguém escreve ou desenha. mostra: a corrente toda. */
  stage: 'frase' | 'elo' | 'mostra' | 'resultado';
  deck: Pick<Card, 'id' | 'text'>[];
  order: Id[];
  round: number;
  links: Link[];
  /** Traços do desenho em andamento, para não se perderem ao sair do app. */
  strokes: Stroke[];
  clock: Clock | null;
  chains: Chain[];
}

type Pre = Pick<Setup<TelefoneOptions>, 'options' | 'custom' | 'adult'>;
const pool = (s: Pre) => poolOf<Card>([...SENTENCES, ...OWN(s.custom)], s.options, s.adult);
export const problem = (s: Pre) => (pool(s).length ? null : NO_CARDS);

export function create(s: Setup<TelefoneOptions>): TelefoneState {
  const deck = deckOf(s.rng, pool(s), s.recent, s.options.rounds + 20).map(({ id, text }) => ({ id, text }));
  if (!deck.length) throw new Error(NO_CARDS);
  const order = turnOrder(s.rng, s.players.map((p) => p.id), s.options.style === 'desenho' && s.options.shuffleOrder);
  return begin({ ...base('telefone', s, 'frase'), stage: 'frase', deck, order, round: 1, links: [], strokes: [], clock: null, chains: [], used: [deck[0]!.id] });
}

const begin = (g: TelefoneState): TelefoneState => ({ ...g, links: [], strokes: [], stage: g.options.style === 'falado' ? 'frase' : 'elo', clock: g.options.style === 'desenho' ? newClock(g.options.time) : null });

export const phrase = (g: TelefoneState) => g.deck[g.chains.length % g.deck.length]!.text;
/** Quem está com o celular agora. */
export const holder = (g: TelefoneState): Id => (g.stage === 'frase' ? g.order[0]! : g.options.style === 'falado' ? g.order.at(-1)! : g.order[g.links.length]!);
export const drawing = (g: TelefoneState) => g.options.style === 'desenho' && g.links.length % 2 === 0;
/** O que a pessoa da vez recebe: a frase, o texto ou o desenho anterior. */
export const received = (g: TelefoneState): Link => g.links.at(-1) ?? { by: '', kind: 'texto', text: phrase(g) };

/** Frase que não serve para essa roda: vem outra no lugar. */
export function swap(g: TelefoneState): TelefoneState {
  at(g, 'frase', 'elo');
  if (g.links.length || g.strokes.length) throw new Error('A corrente já começou');
  const i = g.chains.length;
  const deck = [...g.deck.slice(0, i), ...g.deck.slice(i + 1), g.deck[i]!];
  const { id } = deck[i]!;
  return { ...g, deck, used: g.used.includes(id) ? g.used : [...g.used, id] };
}

/** No falado: a primeira pessoa leu e vai cochichar. */
export const whisper = (g: TelefoneState): TelefoneState => (at(g, 'frase'), { ...g, stage: 'elo' });

export const startDrawing = (g: TelefoneState, now: number): TelefoneState => ({ ...g, clock: g.clock && startClock(g.clock, now) });
export const addStroke = (g: TelefoneState, pts: number[]): TelefoneState => (at(g, 'elo'), drawing(g) ? { ...g, strokes: [...g.strokes, { by: holder(g), pts }] } : g);
export const undo = (g: TelefoneState): TelefoneState => ({ ...g, strokes: g.strokes.slice(0, -1) });

/** Passa adiante. No falado, é o texto final. */
export function pass(g: TelefoneState, text = ''): TelefoneState {
  at(g, 'elo');
  const by = holder(g);
  const link: Link = drawing(g) ? { by, kind: 'desenho', strokes: g.strokes } : { by, kind: 'texto', text: text.trim() };
  if (link.kind === 'texto' && !link.text) throw new Error('Falta escrever');
  const links = [...g.links, link];
  const over = g.options.style === 'falado' || links.length === g.order.length;
  const next = { ...g, links, strokes: [], clock: !over && links.length % 2 === 0 ? newClock(g.options.time) : null };
  return over ? { ...next, stage: 'mostra', chains: [...g.chains, { phrase: phrase(g), order: g.order, links }] } : next;
}

export function next(g: TelefoneState): TelefoneState {
  at(g, 'mostra');
  if (g.round >= g.options.rounds) return finish(g);
  // A frase começa em outra pessoa a cada rodada.
  const order = [...g.order.slice(1), g.order[0]!];
  const { id } = g.deck[g.chains.length % g.deck.length]!;
  return begin({ ...g, round: g.round + 1, order, used: g.used.includes(id) ? g.used : [...g.used, id] });
}

export const finish = (g: TelefoneState): TelefoneState => (at(g, 'mostra'), { ...g, stage: 'resultado', outcome: outcome(g) });

const plain = (w: string) => w.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** Palavras da frase original que ainda aparecem no texto final, na mesma quantidade. */
export function survivors(from: string, to: string): boolean[] {
  const bag = to.split(/\s+/).map(plain).filter(Boolean);
  return from.split(/\s+/).map((w) => {
    const i = bag.indexOf(plain(w));
    if (i < 0) return false;
    bag.splice(i, 1);
    return true;
  });
}

/** Último texto da corrente: o desenho final não vira frase. */
export const lastText = (c: Chain) => c.links.findLast((l) => l.kind === 'texto')?.text ?? '';
export function rate(c: Chain): number {
  const s = survivors(c.phrase, lastText(c));
  return Math.round((s.filter(Boolean).length / s.length) * 100);
}

function outcome(g: TelefoneState): GameOutcome {
  const rates = g.chains.map(rate);
  const average = Math.round(rates.reduce((a, b) => a + b, 0) / rates.length);
  const worst = g.chains[rates.indexOf(Math.min(...rates))]!;
  return {
    title: average === 100 ? 'Linha perfeita' : average >= 50 ? 'Chegou quase inteira' : 'Virou outra história',
    reason: `${average}% das palavras chegaram vivas ao fim${g.chains.length > 1 ? `, em ${plural(g.chains.length, 'rodada', 'rodadas')}` : ''}.`,
    winners: [], ranking: [], points: {}, highlights: g.chains.length > 1 && rates.some((r) => r !== rates[0]) ? [`O pior estrago: "${worst.phrase}" virou "${lastText(worst)}".`] : [],
    truth: g.chains[0]!.phrase, tone: 'festa',
  };
}
