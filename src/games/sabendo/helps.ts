/** Ajudas: o que cada modalidade aceita, quem ainda tem e o que cada uma faz. */
import { extendClock } from '../../engine/clock';
import { seededRng, shuffle } from '../../engine/rng';
import type { Id } from '../../engine/types';
import type { QuizMode, SabendoOptions } from './card';
import { ask, put } from './core';
import { catsWith } from './draw';
import type { Help, SabendoState } from './types';

export const HELP_KEYS: Record<Help, keyof SabendoOptions> = { metade: 'helpHalf', amigo: 'helpFriend', trocar: 'helpSwap', dobrar: 'helpDouble', tempo: 'helpTime', categoria: 'helpCat', vida: 'helpLife' };

/** Só as que fazem sentido em cada modalidade; as outras nem aparecem na tela. */
export const HELPS_FOR: Record<QuizMode, Help[]> = {
  classico: ['metade', 'amigo', 'trocar', 'dobrar', 'tempo', 'categoria'],
  passa: ['metade', 'amigo', 'dobrar', 'tempo'],
  duelo: ['metade', 'amigo', 'trocar', 'tempo'],
  tudo: ['metade', 'amigo', 'trocar', 'tempo', 'categoria'],
  relampago: ['metade', 'tempo'],
  sobrevivencia: ['metade', 'amigo', 'trocar', 'tempo', 'categoria', 'vida'],
  equipes: ['metade', 'trocar', 'dobrar', 'tempo', 'categoria'],
};

export const helpsAtStart = (o: SabendoOptions, ids: readonly Id[]): SabendoState['helps'] =>
  Object.fromEntries(ids.map((id) => [id, Object.fromEntries(HELPS_FOR[o.mode].filter((h) => (o[HELP_KEYS[h]] as number) > 0).map((h) => [h, o[HELP_KEYS[h]] as number]))]));

const EXTRA_SECONDS = 15;
const FRIEND_SECONDS = 20;
const who = (g: SabendoState): Id => (g.stage === 'pergunta' ? g.q!.by : g.order[g.turn]!);

/** Dá para usar agora: ainda tem, a modalidade aceita e ela faria alguma diferença. */
export function canHelp(g: SabendoState, h: Help): boolean {
  if (!((g.helps[who(g)]?.[h] ?? 0) > 0) || !HELPS_FOR[g.mode].includes(h)) return false;
  const before = g.stage === 'vez' || g.stage === 'aposta';
  // Sem duas categorias com pergunta inédita desse nível, não há o que escolher.
  if (h === 'categoria') return before && catsWith(g, g.up.level).length > 1;
  if (h === 'vida') return (before || g.stage === 'pergunta') && g.lives[who(g)]! < g.options.lives;
  const q = g.q;
  if (g.stage !== 'pergunta' || !q) return false;
  if (h === 'metade') return q.gone.length === 0;
  if (h === 'amigo') return !q.friend && g.sides.length > 1;
  if (h === 'trocar') return !q.steal && g.passes === 0;
  if (h === 'dobrar') return !q.double && !q.steal;
  return g.clock !== null;
}

/** `arg`: quem vai soprar, ou a categoria escolhida. Sem poder usar, nada muda. */
export function useHelp(g: SabendoState, h: Help, now: number, arg?: string): SabendoState {
  if (!canHelp(g, h) || ((h === 'amigo' || h === 'categoria') && !arg)) return g;
  const id = who(g);
  const mine = g.helps[id]!;
  const spent: SabendoState = { ...g, helps: { ...g.helps, [id]: { ...mine, [h]: mine[h]! - 1 } } };
  const q = g.q!;
  switch (h) {
    case 'metade': {
      const rng = seededRng(g.seed);
      const wrong = shuffle(rng, [0, 1, 2, 3].filter((i) => i !== q.right)).slice(0, 2);
      return { ...spent, seed: Math.floor(rng() * 2 ** 32), q: { ...q, gone: wrong.sort() } };
    }
    case 'amigo': return { ...spent, q: { ...q, friend: arg! }, clock: g.clock && extendClock(g.clock, FRIEND_SECONDS, now) };
    case 'trocar': {
      // Mesma categoria só quando ela já estava combinada; o nível é sempre o mesmo.
      const next = g.talking || g.mode === 'equipes' ? ask({ ...spent, up: { ...g.up, level: q.level } }, q.by, now) : put(spent, q.by, q.level, g.up.cat, now);
      return { ...next, clock: next.clock && g.clock ? { ...next.clock, endsAt: next.clock.endsAt === null ? null : now + next.clock.total, left: next.clock.total } : next.clock, q: { ...next.q!, ...(q.double ? { double: true as const } : {}), ...(q.rescue ? { rescue: true as const } : {}) } };
    }
    case 'dobrar': return { ...spent, q: { ...q, double: true } };
    case 'tempo': return { ...spent, clock: extendClock(g.clock!, EXTRA_SECONDS, now) };
    case 'categoria': return { ...spent, up: { ...g.up, cat: arg! } };
    case 'vida': return { ...spent, lives: { ...g.lives, [id]: g.lives[id]! + 1 } };
  }
}
