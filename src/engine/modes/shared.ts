import type { ContentSource, WordEntry } from '../content-types';
import { drawFresh, drawSpecial, maxImpostors, recommendedImpostors } from '../draw';
import { pick, randInt } from '../rng';
import type { Id, MatchContent, MatchOptions, OptionKey, Player, RoleId, Seat, Secret, Stage } from '../types';
import type { DealContext } from './definition';

export const COUNT_OPTIONS: OptionKey[] = ['impostors', 'randomCount', 'secretCount'];
export const VOTE_OPTIONS: OptionKey[] = ['format', 'voting', 'selfVote', 'tie', 'revealRoles', 'accusations'];
export const FLOW_OPTIONS: OptionKey[] = ['timer', 'laps', 'cluesPerTurn', 'guided', 'turnTimer', 'shuffleOrder', 'impostorStarts'];
export const GUESS_OPTIONS: OptionKey[] = ['finalGuess', 'guessTries'];
export const TABLE_OPTIONS: OptionKey[] = ['balanced', 'avoidRepeats', 'scoring'];

export const ELIMINATION_WIN =
  'De uma vez: saem os mais votados, um para cada impostor, e o grupo só vence se pegar todos. Um por rodada: o grupo vence ao tirar todos, e os impostores ao empatar em número com o resto da roda.';
export const ELIMINATION_SCORE = 'Grupo: 2 pontos, mais 1 para quem votou certo no voto secreto. Impostor: 3 pontos, mais 1 se não foi pego.';

export const wordPlay = (o: MatchOptions): Stage => (o.guided ? 'turnos' : 'discussao');

export function impostorCount(players: number, o: Pick<MatchOptions, 'impostors'>): number {
  return o.impostors === 0 ? recommendedImpostors(players) : Math.min(o.impostors, maxImpostors(players));
}

/** Sorteia quem são os impostores, respeitando limites e a quantidade sorteada. */
export function drawImpostors(ctx: DealContext): Id[] {
  const max = impostorCount(ctx.players.length, ctx.options);
  const count = ctx.options.randomCount ? randInt(ctx.rng, 1, max) : max;
  return drawSpecial(ctx.rng, ctx.players.map((p) => p.id), count, ctx.options.balanced, ctx.memory);
}

export const seat = (player: Player, role: RoleId, item: string, secret: Secret): Seat => ({ player, role, item, secret, alive: true });

/** Nota de quem sabe que é impostor, com ou sem a lista de parceiros. */
export function partnersNote(ctx: DealContext, me: Id, impostors: Id[], base: string): string {
  if (!ctx.options.impostorsKnow) return base;
  const names = ctx.players.filter((p) => impostors.includes(p.id) && p.id !== me).map((p) => p.name);
  if (names.length === 0) return base;
  return `${base} Com você: ${names.join(', ')}.`;
}

export const byDifficulty = <T extends { difficulty: string }>(list: T[], o: MatchOptions): T[] =>
  o.difficulty === 'misturado' ? list : list.filter((x) => x.difficulty === o.difficulty || x.difficulty === 'livre');

export const NO_WORDS = 'Nenhuma palavra das categorias escolhidas serve aqui. Escolha mais categorias ou outra dificuldade.';
export const NO_PAIRS = 'As categorias escolhidas não têm pares de palavras nessa dificuldade. Escolha mais categorias.';

export const wordPool = (s: ContentSource, o: MatchOptions) => byDifficulty(s.words, o);

/** Palavras que formam par na distância pedida: com parecida própria ou com vizinhas na categoria. */
export function pairPool(s: ContentSource, o: MatchOptions): WordEntry[] {
  const pool = wordPool(s, o);
  if (o.pairDistance === 'par') return pool.filter((w) => w.alt);
  const size = new Map<string, number>();
  for (const w of s.words) size.set(w.categoryId, (size.get(w.categoryId) ?? 0) + 1);
  return pool.filter((w) => size.get(w.categoryId)! > 1);
}

/** A outra palavra do par. Sem ninguém na distância pedida, vale qualquer uma da mesma categoria. */
function partner(ctx: DealContext, w: WordEntry): string {
  const far = ctx.options.pairDistance;
  if (far === 'par') return w.alt!;
  const family = ctx.source.words.filter((x) => x.categoryId === w.categoryId && x.word !== w.word);
  const close = family.filter((x) => (x.group === w.group) === (far === 'tema'));
  return pick(ctx.rng, close.length ? close : family).word;
}

export function wordContent(ctx: DealContext, w: WordEntry, label = 'A palavra era'): MatchContent {
  return {
    id: w.id,
    kind: 'palavras',
    label,
    truth: w.word,
    alt: w.alt ?? '',
    category: w.category,
    categoryId: w.categoryId,
    ...(w.forbidden.length ? { forbidden: pick(ctx.rng, w.forbidden) } : {}),
  };
}

/** Sorteia um par e decide na moeda qual das duas palavras fica com a maioria. */
export function drawPair(ctx: DealContext, pool: WordEntry[]): { main: string; alt: string; content: MatchContent } {
  const w = drawFresh(ctx.rng, pool, ctx.recent);
  const other = partner(ctx, w);
  const flip = ctx.rng() < 0.5;
  const main = flip ? other : w.word;
  const alt = flip ? w.word : other;
  return { main, alt, content: { ...wordContent(ctx, w), truth: main, alt } };
}
