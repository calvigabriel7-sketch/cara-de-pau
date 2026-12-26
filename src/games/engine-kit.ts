/** Peças de regra que vários jogos usam. Tudo puro. */
import { pick, shuffle, uid, type Rng } from '../engine/rng';
import type { Difficulty, Id, Player } from '../engine/types';
import { OWN_PACK, type CustomItem, type GameOutcome, type GameState, type Setup } from './types';

export interface Card {
  id: string;
  pack: string;
  text: string;
  level: Difficulty | 'livre';
}

/** Começo comum a todos os jogos. */
export function base<O extends object>(game: GameState['game'], s: Setup<O>, stage: string): GameState<O> {
  if (new Set(s.players.map((p) => p.id)).size !== s.players.length) throw new Error('Jogador repetido');
  return { id: uid(s.rng), game, number: s.number, players: s.players, options: s.options, stage, outcome: null, used: [] };
}

export function at<S extends GameState>(g: S, ...stages: string[]): void {
  if (!stages.includes(g.stage)) throw new Error(`Ação inválida na etapa ${g.stage}`);
}

export const playerOf = (g: Pick<GameState, 'players'>, id: Id): Player => {
  const p = g.players.find((x) => x.id === id);
  if (!p) throw new Error(`Jogador ${id} não está no jogo`);
  return p;
};
export const nameOf = (g: Pick<GameState, 'players'>, id: Id) => playerOf(g, id).name;
export const idsOf = (g: Pick<GameState, 'players'>) => g.players.map((p) => p.id);
export const zero = (ids: readonly Id[], n = 0): Record<Id, number> => Object.fromEntries(ids.map((id) => [id, n]));
export const list = (names: readonly string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`);
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Ordem das vezes: a da roda, começando em alguém sorteado, ou toda embaralhada. */
export function turnOrder(rng: Rng, ids: readonly Id[], shuffled: boolean): Id[] {
  if (shuffled) return shuffle(rng, ids);
  const start = Math.floor(rng() * ids.length);
  return [...ids.slice(start), ...ids.slice(0, start)];
}

/** O que a turma escreveu, no formato de carta. */
export const ownCards = (custom: readonly CustomItem[], kind?: string): Card[] =>
  custom.filter((c) => !kind || c.kind === kind).map((c) => ({ id: `${OWN_PACK}/${c.id}`, pack: OWN_PACK, text: c.text, level: 'livre' }));

/** Cartas dos pacotes marcados. Pacote 18+ só passa com `adult`, mesmo que esteja marcado. */
export function poolOf<C extends Pick<Card, 'pack' | 'level'>>(cards: readonly C[], o: { packs: string[]; difficulty?: string }, adult: boolean, adultPacks: readonly string[] = []): C[] {
  return cards.filter((c) => o.packs.includes(c.pack) && (adult || !adultPacks.includes(c.pack)) && (!o.difficulty || o.difficulty === 'misturado' || c.level === 'livre' || c.level === o.difficulty));
}

/**
 * Baralho sem repetição: primeiro o que nunca saiu neste aparelho, depois do que saiu há mais
 * tempo para o mais recente. Dentro de cada parte, embaralhado.
 */
export function deckOf<C extends { id: string }>(rng: Rng, pool: readonly C[], recent: readonly string[], size: number): C[] {
  const age = new Map(recent.map((id, i) => [id, i]));
  const fresh = shuffle(rng, pool.filter((c) => !age.has(c.id)));
  if (fresh.length >= size) return fresh.slice(0, size);
  const old = pool.filter((c) => age.has(c.id)).sort((a, b) => age.get(a.id)! - age.get(b.id)!);
  return [...fresh, ...shuffle(rng, old.slice(0, size - fresh.length))];
}

/** Agrupa por pontuação, da maior para a menor. */
export function places(ids: readonly Id[], score: (id: Id) => number): Id[][] {
  const levels = [...new Set(ids.map(score))].sort((a, b) => b - a);
  return levels.map((v) => ids.filter((id) => score(id) === v));
}

/** Resultado de jogo por pontos: vence quem tem mais, desde que alguém tenha pontuado. */
export function byPoints(g: Pick<GameState, 'players'>, points: Record<Id, number>, text: { title: (names: string, tie: boolean) => string; reason: (names: string, best: number, tie: boolean) => string; nobody: [string, string] }): Pick<GameOutcome, 'title' | 'reason' | 'winners' | 'ranking' | 'points' | 'tone'> {
  const ids = idsOf(g);
  const best = Math.max(...ids.map((id) => points[id] ?? 0));
  if (best <= 0) return { title: text.nobody[0], reason: text.nobody[1], winners: [], ranking: [], points, tone: 'queda' };
  const winners = ids.filter((id) => (points[id] ?? 0) === best);
  const names = list(winners.map((id) => nameOf(g, id)));
  return { title: text.title(names, winners.length > 1), reason: text.reason(names, best, winners.length > 1), winners, ranking: places(ids, (id) => points[id] ?? 0), points, tone: 'vitoria' };
}

/** Troca {nome} por alguém da roda. `avoid` fica de fora quando der. */
export function withNames(rng: Rng, text: string, people: readonly Player[], avoid: readonly Id[] = []): string {
  if (!text.includes('{nome}')) return text;
  const free = people.filter((p) => !avoid.includes(p.id));
  return text.replaceAll('{nome}', pick(rng, free.length ? free : people).name);
}

export { ownCards as OWN };
export const NO_CARDS = 'Nada nas categorias marcadas com essas escolhas. Marque mais categorias.';
