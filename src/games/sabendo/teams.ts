/** Times: divisão, nome e cor. */
import type { Paper } from '../../engine/modes';
import { shuffle, type Rng } from '../../engine/rng';
import type { Id, Player } from '../../engine/types';
import type { GameState } from '../types';
import { teamsOf, type SabendoOptions } from './card';
import type { SabendoState, Side } from './types';

export const TEAM_PAPERS: Paper[] = ['vermelho', 'azul', 'verde', 'amarelo', 'lilas', 'laranja', 'rosa', 'branco'];
/** Bichos do folclore, cada um com a sua cor. As iniciais não se repetem: são elas que aparecem na bandeira. */
const NAMES: Partial<Record<Paper, string>> = { vermelho: 'Saci', azul: 'Iara', verde: 'Cuca', amarelo: 'Boitatá', lilas: 'Mula', laranja: 'Lobisomem' };
export const TEAM_NAME_LIMIT = 16;

/** Quem é de cada time, com diferença de no máximo uma pessoa. */
export function split(rng: Rng, ids: readonly Id[], teams: number, how: SabendoOptions['forming']): Id[][] {
  const list = how === 'sorteio' ? shuffle(rng, ids) : ids;
  return Array.from({ length: teams }, (_, t) => list.filter((_, i) => i % teams === t));
}

/** Times novos. Com a mesma turma da partida anterior, nomes, cores e divisão feita à mão continuam. */
export function formTeams(rng: Rng, players: readonly Player[], o: SabendoOptions, before?: GameState | null): Side[] {
  const n = teamsOf(o, players.length);
  const old = before?.game === 'sabendo' && (before as SabendoState).mode === 'equipes' && (before as SabendoState).sides.length === n ? (before as SabendoState).sides : null;
  const ids = players.map((p) => p.id);
  const same = old && old.flatMap((s) => s.members).sort().join() === [...ids].sort().join();
  const groups = same && o.forming === 'manual' ? old.map((s) => s.members) : split(rng, ids, n, o.forming);
  return groups.map((members, i) => ({ id: `time${i + 1}`, name: old?.[i]?.name ?? NAMES[TEAM_PAPERS[i]!]!, paper: old?.[i]?.paper ?? TEAM_PAPERS[i]!, members }));
}

/** Passa a pessoa para outro time. */
export const moveTo = (sides: readonly Side[], id: Id, team: Id): Side[] => sides.map((s) => ({ ...s, members: s.id === team ? [...s.members.filter((m) => m !== id), id] : s.members.filter((m) => m !== id) }));

/** Nome e cor. Cor que outro time já usa é trocada com ele; nome vazio ou repetido não entra. */
export function restyle(sides: readonly Side[], team: Id, look: { name?: string; paper?: Paper }): Side[] {
  const me = sides.find((s) => s.id === team)!;
  const name = look.name?.trim().replace(/\s+/g, ' ').slice(0, TEAM_NAME_LIMIT);
  const free = name && !sides.some((s) => s.id !== team && s.name.toLowerCase() === name.toLowerCase());
  return sides.map((s) => {
    if (s.id === team) return { ...s, ...(free ? { name } : {}), ...(look.paper ? { paper: look.paper } : {}) };
    return look.paper && s.paper === look.paper ? { ...s, paper: me.paper! } : s;
  });
}

/** Quem toca na tela pelo time nesta rodada: um por vez, sem repetir até todos irem. */
export const spokesman = (side: Side, round: number): Id => side.members[(round - 1) % side.members.length]!;
