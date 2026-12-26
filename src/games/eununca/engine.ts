import { at, base, byPoints, deckOf, idsOf, nameOf, NO_CARDS, ownCards, places, plural, poolOf, zero, type Card } from '../engine-kit';
import type { Id } from '../../engine/types';
import type { GameOutcome, GameState, Setup } from '../types';
import { PACKS, type EuNuncaOptions } from './card';
import { PHRASES } from './content';

export interface EuNuncaState extends GameState<EuNuncaOptions> {
  stage: 'frase' | 'resultado';
  deck: Pick<Card, 'id' | 'text'>[];
  at: number;
  /** Frases que valeram (as puladas não contam). */
  done: number;
  fingers: Record<Id, number>;
  did: Record<Id, number>;
  log: { text: string; who: Id[] }[];
}

const REACH = { leve: ['facil'], medio: ['facil', 'medio'], tudo: ['facil', 'medio', 'dificil'] };
const pool = (s: Pick<Setup<EuNuncaOptions>, 'options' | 'custom' | 'adult'>) =>
  poolOf([...PHRASES, ...ownCards(s.custom)], { packs: s.options.packs }, s.adult, PACKS.filter((p) => p.adult).map((p) => p.id)).filter((c) => c.level === 'livre' || REACH[s.options.heat].includes(c.level));

export const problem = (s: Pick<Setup<EuNuncaOptions>, 'options' | 'custom' | 'adult'>) => (pool(s).length < 5 ? NO_CARDS : null);

export function create(s: Setup<EuNuncaOptions>): EuNuncaState {
  const deck = deckOf(s.rng, pool(s), s.recent, 300).map((c) => ({ id: c.id, text: `Eu nunca ${c.text.replace(/^eu nunca\s+/i, '')}` }));
  if (!deck.length) throw new Error(NO_CARDS);
  const ids = s.players.map((p) => p.id);
  return { ...base('eununca', s, 'frase'), stage: 'frase', deck, at: 0, done: 0, fingers: zero(ids, s.options.fingers), did: zero(ids), log: [], used: [deck[0]!.id] };
}

/** Quem ainda tem dedo. Nos outros estilos, todo mundo. */
export const inPlay = (g: EuNuncaState) => (g.options.style === 'dedos' ? g.players.filter((p) => g.fingers[p.id]! > 0) : g.players);
export const total = (g: EuNuncaState) => (g.options.style === 'dedos' ? null : Math.min(g.options.rounds, g.deck.length));

function next(g: EuNuncaState): EuNuncaState {
  // Acabou o que havia para dizer: termina com o placar que estiver.
  if (g.at + 1 >= g.deck.length) return end(g);
  const card = g.deck[g.at + 1]!;
  return { ...g, at: g.at + 1, used: [...g.used, card.id] };
}

export const skip = (g: EuNuncaState): EuNuncaState => (at(g, 'frase'), next(g));

/** Fecha a frase com quem já fez. No estilo livre a lista vem vazia. */
export function confess(g: EuNuncaState, who: Id[]): EuNuncaState {
  at(g, 'frase');
  const valid = inPlay(g).map((p) => p.id);
  if (who.some((id) => !valid.includes(id))) throw new Error('Essa pessoa já saiu');
  const fingers = { ...g.fingers };
  const did = { ...g.did };
  for (const id of who) {
    did[id]!++;
    if (g.options.style === 'dedos') fingers[id]!--;
  }
  const now = { ...g, fingers, did, done: g.done + 1, log: [...g.log, { text: g.deck[g.at]!.text, who }] };
  if (g.options.style === 'dedos') return inPlay(now).length <= 1 ? end(now) : next(now);
  return now.done >= total(now)! ? end(now) : next(now);
}

export function end(g: EuNuncaState): EuNuncaState {
  at(g, 'frase');
  return { ...g, stage: 'resultado', outcome: outcome(g) };
}

function outcome(g: EuNuncaState): GameOutcome {
  const ids = idsOf(g);
  const highlights: string[] = [];
  const tops = places(ids, (id) => g.did[id]!);
  if (g.options.style !== 'livre' && g.did[tops[0]![0]!]! > 0 && tops.length > 1) {
    highlights.push(`${nameOf(g, tops[0]![0]!)} já fez ${plural(g.did[tops[0]![0]!]!, 'coisa', 'coisas')} dessa lista.`);
    highlights.push(`${nameOf(g, tops.at(-1)![0]!)} é quem menos tem história: ${g.did[tops.at(-1)![0]!]}.`);
  }
  const alone = g.log.filter((l) => l.who.length === 1).at(-1);
  if (alone) highlights.push(`Só ${nameOf(g, alone.who[0]!)}: "${alone.text}".`);
  const common = { highlights, truth: plural(g.done, 'frase', 'frases') };
  if (g.options.style === 'livre') return { ...common, title: 'Agora vocês se conhecem', reason: `${plural(g.done, 'frase', 'frases')} e nenhuma desculpa.`, winners: [], ranking: [], points: {}, tone: 'festa' };
  if (g.options.style === 'pontos')
    return { ...common, ...byPoints(g, g.did, { title: (_, tie) => (tie ? 'Já fizeram de tudo' : 'Já fez de tudo'), reason: (n, b, tie) => `${n} ${tie ? 'lideram' : 'lidera'} com ${plural(b, 'confissão', 'confissões')}.`, nobody: ['Ninguém fez nada', 'Uma roda de santos. Ou de mentirosos.'] }), tone: 'festa' };
  const ranking = places(ids, (id) => g.fingers[id]!);
  const best = g.fingers[ranking[0]![0]!]!;
  if (best <= 0) return { ...common, title: 'Ninguém escapou', reason: 'Os últimos dedos caíram juntos.', winners: [], ranking: [], points: {}, tone: 'queda' };
  const names = ranking[0]!.map((id) => nameOf(g, id));
  return { ...common, title: names.length > 1 ? 'Os mais comportados' : 'Sobrou um santo', reason: `${names.join(' e ')} ${names.length > 1 ? 'terminaram' : 'terminou'} com ${plural(best, 'dedo', 'dedos')} de pé.`, winners: ranking.length > 1 ? ranking[0]! : [], ranking, points: g.fingers, tone: 'vitoria' };
}
