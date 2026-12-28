/** Sorteio de perguntas: categorias, níveis, repetição e a ordem das respostas. */
import { pick, seededRng, shuffle, type Rng } from '../../engine/rng';
import { OWN_PACK, type Setup } from '../types';
import { BY_ID, QUESTIONS } from './bank';
import type { SabendoOptions } from './card';
import { fromOwn } from './own';
import { LEVELS, type Level, type Question, type SabendoState } from './types';

/** Categoria da turma marcada: sozinha, ou junto com todas em "Da turma". */
const allowed = (q: Question, packs: readonly string[]) => packs.includes(q.cat) || (q.cat.startsWith('own-') && packs.includes(OWN_PACK));

/** Tudo o que pode sair com essas escolhas. */
export function eligible(s: Pick<Setup<SabendoOptions>, 'options' | 'custom'>): { bank: Question[]; own: Question[] } {
  const { packs, difficulty } = s.options;
  // Na sobrevivência a dificuldade é só o começo; nas outras, vale para a partida toda.
  const only = difficulty === 'misturado' || (s.options.mode === 'sobrevivencia' && s.options.rise) ? null : difficulty;
  const ok = (q: Question) => allowed(q, packs) && (!only || q.level === only);
  return { bank: QUESTIONS.filter(ok), own: fromOwn(s.custom).filter(ok) };
}

/**
 * Níveis das rodadas quando a dificuldade é misturada: em cada bloco de cinco, duas fáceis, duas
 * médias e uma difícil, ou uma fácil, duas médias, uma difícil e uma de especialista.
 */
export function planFor(rng: Rng, difficulty: SabendoOptions['difficulty'], n: number): Level[] {
  if (difficulty !== 'misturado') return Array.from({ length: n }, () => difficulty);
  const out: Level[] = [];
  for (let block = 0; out.length < n; block++) {
    const mix: Level[] = block % 2 ? ['facil', 'medio', 'medio', 'dificil', 'especialista'] : ['facil', 'facil', 'medio', 'medio', 'dificil'];
    // A primeira de todas é sempre tranquila.
    const next = shuffle(rng, mix);
    if (block === 0) next.sort((a, b) => Number(b === 'facil') - Number(a === 'facil'));
    out.push(...(block === 0 ? [next[0]!, ...shuffle(rng, next.slice(1))] : next));
  }
  return out.slice(0, n);
}

export const find = (g: Pick<SabendoState, 'own'>, id: string): Question | undefined => BY_ID.get(id) ?? g.own.find((q) => q.id === id);

/** Níveis a tentar, do pedido para os vizinhos. */
const near = (level: Level) => [...LEVELS].sort((a, b) => Math.abs(LEVELS.indexOf(a) - LEVELS.indexOf(level)) - Math.abs(LEVELS.indexOf(b) - LEVELS.indexOf(level)));

/** Perguntas ainda não usadas nesta partida, desse nível. */
const left = (g: SabendoState, level: Level, cat: string | null) => [...g.deck, ...g.stale].filter((id) => { const q = find(g, id); return q?.level === level && (!cat || q.cat === cat) && !g.used.includes(id); }).length;

/**
 * Nível que dá para manter igual para as `n` perguntas da rodada. Se o pedido acabou, a rodada
 * inteira muda para o vizinho mais próximo: ninguém fica com a fácil enquanto outro pega a difícil.
 */
export const levelFor = (g: SabendoState, wanted: Level, n: number, cat: string | null = null): Level => near(wanted).find((l) => left(g, l, cat) >= n) ?? near(wanted).find((l) => left(g, l, cat) > 0) ?? wanted;

/** Categorias que ainda têm pelo menos `n` perguntas inéditas na partida, desse nível. */
export function catsWith(g: SabendoState, level: Level, n = 1): string[] {
  const count = new Map<string, number>();
  for (const id of [...g.deck, ...g.stale]) {
    const q = find(g, id);
    if (q?.level === level && !g.used.includes(id)) count.set(q.cat, (count.get(q.cat) ?? 0) + 1);
  }
  return [...count].filter(([, x]) => x >= n).map(([cat]) => cat);
}
/** Sorteia a categoria antes da pergunta, sem repetir a última quando há outra. */
export function pickCat(g: SabendoState, level: Level, n = 1): [string | null, SabendoState] {
  const rng = seededRng(g.seed);
  const cats = near(level).map((l) => catsWith(g, l, n)).find((c) => c.length) ?? [];
  const other = cats.filter((c) => c !== g.q?.cat);
  return [cats.length ? pick(rng, other.length ? other : cats) : null, { ...g, seed: Math.floor(rng() * 2 ** 32) }];
}

/**
 * Tira uma pergunta. Primeiro as que nunca saíram neste aparelho, com as categorias se revezando
 * por igual; depois as que saíram há mais tempo; esgotou tudo, volta a primeira usada nesta partida.
 */
export function draw(g: SabendoState, level: Level, cat: string | null = null): [Question, SabendoState] {
  const rng = seededRng(g.seed);
  const seed = Math.floor(rng() * 2 ** 32);
  const get = (id: string) => find(g, id);
  for (const l of near(level)) {
    const fits = (id: string) => { const q = get(id); return q?.level === l && (!cat || q.cat === cat); };
    const fresh = g.deck.filter(fits);
    if (fresh.length) {
      const cats = [...new Set(fresh.map((id) => get(id)!.cat))];
      const other = cats.filter((c) => c !== g.q?.cat);
      const from = pick(rng, other.length ? other : cats);
      const id = fresh.find((x) => get(x)!.cat === from)!;
      return [get(id)!, { ...g, seed, deck: g.deck.filter((x) => x !== id) }];
    }
    const old = g.stale.filter(fits);
    if (old.length) {
      const id = pick(rng, old.slice(0, Math.max(3, Math.ceil(old.length / 4))));
      return [get(id)!, { ...g, seed, stale: g.stale.filter((x) => x !== id) }];
    }
  }
  const again = g.used.filter((id) => { const q = get(id); return q && (!cat || q.cat === cat) && id !== g.q?.id; });
  const id = again[0] ?? g.used[0]!;
  if (!get(id)) throw new Error('Nenhuma pergunta para sortear');
  // A que voltou vai para o fim da fila, para as outras também voltarem.
  return [get(id)!, { ...g, seed, used: [...g.used.filter((x) => x !== id), id] }];
}

/** Baralho da partida: o que nunca saiu e, à parte, o que já saiu, do mais antigo para o mais novo. */
export function decks(rng: Rng, pool: readonly Question[], recent: readonly string[]): { deck: string[]; stale: string[] } {
  const seen = new Set(recent);
  const ids = pool.map((q) => q.id);
  const has = new Set(ids);
  return { deck: shuffle(rng, ids.filter((id) => !seen.has(id))), stale: recent.filter((id) => has.has(id)) };
}

/** As quatro respostas em ordem sorteada, cada posição com a mesma chance de ser a certa. */
export function deal(q: Question, g: SabendoState): [{ options: string[]; right: number }, SabendoState] {
  const rng = seededRng(g.seed);
  const order = shuffle(rng, [0, 1, 2, 3]);
  return [{ options: order.map((i) => q.options[i]!), right: order.indexOf(0) }, { ...g, seed: Math.floor(rng() * 2 ** 32) }];
}
