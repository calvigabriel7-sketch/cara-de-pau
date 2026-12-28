/** Chave dos duelos: mata-mata, todos contra todos e quem ganha fica. */
import type { Id } from '../../engine/types';
import type { SabendoOptions } from './card';
import type { Bracket, Fight } from './types';

export const fight = (a: Id, b: Id): Fight => ({ a, b, hits: [[], []], winner: null });

/** Fase de mata-mata. Sem potência de dois, os do fim jogam uma preliminar e os outros esperam. */
const SIZES: Record<number, string> = { 2: 'Final', 4: 'Semifinal', 8: 'Quartas de final', 16: 'Oitavas de final' };
function phase(ids: readonly Id[]): Pick<Bracket, 'waiting'> & { fights: Fight[]; name: string } {
  const low = 2 ** Math.floor(Math.log2(ids.length));
  const extra = ids.length === low ? ids.length : 2 * (ids.length - low);
  const waiting = ids.slice(0, ids.length - extra);
  const play = ids.slice(ids.length - extra);
  return { waiting, name: SIZES[ids.length] ?? 'Preliminar', fights: Array.from({ length: extra / 2 }, (_, i) => fight(play[2 * i]!, play[2 * i + 1]!)) };
}

/** Todos contra todos, em rodadas em que ninguém joga duas vezes (método do círculo). */
function circle(ids: readonly Id[]): Fight[] {
  const list: (Id | null)[] = ids.length % 2 ? [...ids, null] : [...ids];
  const n = list.length;
  const out: Fight[] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const [a, b] = [list[i]!, list[n - 1 - i]!];
      if (a && b) out.push(r % 2 ? fight(b, a) : fight(a, b));
    }
    list.splice(1, 0, list.pop()!);
  }
  return out;
}

export function openBracket(ids: readonly Id[], cup: SabendoOptions['cup']): Bracket {
  if (ids.length === 2) return { phases: [[fight(ids[0]!, ids[1]!)]], names: ['Duelo único'], waiting: [], queue: [] };
  if (cup === 'fila') return { phases: [[fight(ids[0]!, ids[1]!)]], names: ['Primeiro desafio'], waiting: [], queue: ids.slice(2) };
  if (cup === 'todos') return { phases: [circle(ids)], names: ['Todos contra todos'], waiting: [], queue: [] };
  const { fights, waiting, name } = phase(ids);
  return { phases: [fights], names: [name], waiting, queue: [] };
}

export const nowFight = (b: Bracket): Fight | undefined => b.phases.at(-1)!.find((f) => !f.winner);
export const allFights = (b: Bracket) => b.phases.flat();
const loser = (f: Fight) => (f.winner === f.a ? f.b : f.a);
const hits = (f: Fight, id: Id) => f.hits[f.a === id ? 0 : 1].filter(Boolean).length;

export interface Standing { id: Id; played: number; won: number; diff: number }
/** Tabela: vitórias e, no empate, saldo de acertos. */
export function table(b: Bracket, ids: readonly Id[]): Standing[] {
  const fights = b.phases[0]!.filter((f) => f.winner);
  return ids.map((id) => {
    const mine = fights.filter((f) => f.a === id || f.b === id);
    return { id, played: mine.length, won: mine.filter((f) => f.winner === id).length, diff: mine.reduce((n, f) => n + hits(f, id) - hits(f, f.a === id ? f.b : f.a), 0) };
  }).sort((x, y) => y.won - x.won || y.diff - x.diff);
}

/** Próximos duelos depois que a fase acabou, ou `null` se já há campeão. */
export function nextPhase(b: Bracket, ids: readonly Id[], cup: SabendoOptions['cup']): Bracket | null {
  const done = b.phases.at(-1)!;
  if (ids.length === 2) return null;
  if (cup === 'fila') {
    const [next, ...queue] = b.queue;
    return next ? { ...b, phases: [...b.phases, [fight(done[0]!.winner!, next)]], names: [...b.names, queue.length ? `Desafio ${b.phases.length + 1}` : 'Último desafio'], queue } : null;
  }
  if (cup === 'todos' && !b.playoff) {
    const t = table(b, ids);
    const tied = t.filter((x) => x.won === t[0]!.won && x.diff === t[0]!.diff).map((x) => x.id);
    if (tied.length < 2) return null;
    const { fights, waiting } = phase(tied);
    return { ...b, phases: [...b.phases, fights], names: [...b.names, 'Desempate'], waiting, playoff: true };
  }
  const alive = [...b.waiting, ...done.map((f) => f.winner!)];
  if (alive.length < 2) return null;
  const { fights, waiting, name } = phase(alive);
  return { ...b, phases: [...b.phases, fights], names: [...b.names, b.playoff ? 'Desempate' : name], waiting };
}

/** Colocação final. Quem cai na mesma fase do mata-mata divide o lugar. */
export function standings(b: Bracket, ids: readonly Id[], cup: SabendoOptions['cup']): Id[][] {
  if (cup === 'todos' && ids.length > 2) {
    const t = table(b, ids);
    const groups: Id[][] = [];
    for (const [i, x] of t.entries()) {
      const p = t[i - 1];
      if (p && p.won === x.won && p.diff === x.diff) groups.at(-1)!.push(x.id);
      else groups.push([x.id]);
    }
    if (!b.playoff) return groups;
    const knocked = knockout(b.phases.slice(1));
    return [...knocked, ...groups.slice(1)];
  }
  return knockout(b.phases);
}
function knockout(phases: readonly Fight[][]): Id[][] {
  const last = phases.at(-1)!.at(-1)!;
  return [[last.winner!], ...[...phases].reverse().map((p) => p.map(loser))];
}
