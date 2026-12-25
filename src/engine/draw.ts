import { pick, shuffle, type Rng } from './rng';
import type { Id } from './types';

/**
 * Memória dos sorteios entre partidas. `drought` conta quantas partidas seguidas
 * cada pessoa passou SEM papel especial.
 */
export interface DrawMemory {
  drought: Record<Id, number>;
}

/** Peso máximo do sorteio equilibrado. Mantém o resultado imprevisível. */
const MAX_WEIGHT = 3;

/**
 * Peso de alguém no sorteio equilibrado: 1 para quem acabou de ser impostor, subindo
 * 0,4 por partida em jejum até 3. Ninguém chega a zero, então ninguém fica "seguro".
 */
export const droughtWeight = (n: number) => Math.min(MAX_WEIGHT, 1 + 0.4 * n);

/** Escolhe quem recebe os papéis especiais, sem reposição. */
export function drawSpecial(rng: Rng, ids: readonly Id[], count: number, balanced: boolean, memory: DrawMemory): Id[] {
  if (count >= ids.length) return shuffle(rng, ids);
  if (!balanced) return shuffle(rng, ids).slice(0, count);
  const pool = ids.map((id) => ({ id, w: droughtWeight(memory.drought[id] ?? 0) }));
  const out: Id[] = [];
  while (out.length < count) {
    let r = rng() * pool.reduce((s, p) => s + p.w, 0);
    let i = 0;
    while (i < pool.length - 1 && r >= pool[i]!.w) r -= pool[i++]!.w;
    out.push(pool.splice(i, 1)[0]!.id);
  }
  return out;
}

/** Atualiza o jejum depois de distribuir os papéis. */
export function updateDrought(memory: DrawMemory, ids: readonly Id[], special: readonly Id[]): DrawMemory {
  const drought = { ...memory.drought };
  for (const id of ids) drought[id] = special.includes(id) ? 0 : (drought[id] ?? 0) + 1;
  return { drought };
}

/**
 * Sorteia um item evitando os usados recentemente. `recent` vai do mais antigo ao mais
 * novo. Quando tudo já saiu, volta a sortear entre a metade usada há mais tempo.
 */
export function drawFresh<T extends { id: string }>(rng: Rng, pool: readonly T[], recent: readonly string[]): T {
  const age = new Map(recent.map((id, i) => [id, i]));
  const fresh = pool.filter((x) => !age.has(x.id));
  if (fresh.length) return pick(rng, fresh);
  const old = [...pool].sort((a, b) => age.get(a.id)! - age.get(b.id)!);
  return pick(rng, old.slice(0, Math.max(1, Math.ceil(old.length / 2))));
}

/** Limite do histórico de conteúdo guardado no aparelho. */
export const HISTORY_LIMIT = 600;

export const pushHistory = (recent: readonly string[], id: string) =>
  [...recent.filter((x) => x !== id), id].slice(-HISTORY_LIMIT);

/** Impostores precisam começar em minoria estrita. */
export const maxImpostors = (players: number) => Math.max(1, Math.floor((players - 1) / 2));

export function recommendedImpostors(players: number): number {
  if (players <= 6) return 1;
  if (players <= 11) return 2;
  if (players <= 16) return 3;
  if (players <= 21) return 4;
  return 5;
}

/** Cadeia de perguntas: cada pessoa pergunta uma vez e responde uma vez, nunca a si mesma. */
export function questionChain(rng: Rng, order: readonly Id[]): Id[] {
  const ring = shuffle(rng, order);
  return order.map((id) => ring[(ring.indexOf(id) + 1) % ring.length]!);
}
