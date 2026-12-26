import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MAX_PLAYERS } from '../config/app';
import { deviceRng, uid } from '../engine/rng';
import type { Id, Player } from '../engine/types';
import { persisted } from './storage';

export const FACE_COUNT = 24;
export const NAME_LIMIT = 16;

export interface Group {
  id: string;
  name: string;
  players: Player[];
}

interface RosterData {
  players: Player[];
  /** Grupo salvo que está na roda, para as estatísticas da turma. */
  groupId: string | null;
  groups: Group[];
  /** Todo mundo que já jogou neste aparelho, para reaproveitar o cadastro pelo nome. */
  known: Player[];
}

interface RosterState extends RosterData {
  /** Aceita um ou vários nomes, separados por vírgula, ponto e vírgula ou linha. Devolve o que não entrou. */
  add: (input: string) => { added: number; repeated: string[]; full: boolean };
  rename: (id: Id, name: string) => boolean;
  setAvatar: (id: Id, avatar: number) => void;
  remove: (id: Id) => void;
  move: (id: Id, to: number) => void;
  clear: () => void;
  saveGroup: (name: string) => void;
  loadGroup: (id: string) => void;
  renameGroup: (id: string, name: string) => void;
  deleteGroup: (id: string) => void;
}

export const normalName = (t: string) => t.trim().replace(/\s+/g, ' ').slice(0, NAME_LIMIT).trim();
const key = (t: string) => normalName(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const splitNames = (input: string) => input.split(/[\n,;]+/).map(normalName).filter(Boolean);

function freeFace(taken: number[]): number {
  const free = Array.from({ length: FACE_COUNT }, (_, i) => i).filter((i) => !taken.includes(i));
  return free.length ? free[Math.floor(deviceRng() * free.length)]! : Math.floor(deviceRng() * FACE_COUNT);
}

export const useRoster = create<RosterState>()(
  persist(
    (set, get) => ({
      players: [],
      groupId: null,
      groups: [],
      known: [],
      add(input) {
        const players = [...get().players];
        const known = [...get().known];
        const repeated: string[] = [];
        let added = 0;
        let full = false;
        for (const name of splitNames(input)) {
          if (players.some((p) => key(p.name) === key(name))) {
            repeated.push(name);
            continue;
          }
          if (players.length >= MAX_PLAYERS) {
            full = true;
            break;
          }
          const old = known.find((p) => key(p.name) === key(name) && !players.some((x) => x.id === p.id));
          const taken = players.map((p) => p.avatar);
          const player: Player = old
            ? { ...old, name, avatar: taken.includes(old.avatar) ? freeFace(taken) : old.avatar }
            : { id: uid(), name, avatar: freeFace(taken) };
          if (!old) known.push(player);
          players.push(player);
          added++;
        }
        set({ players, known: known.slice(-300) });
        return { added, repeated, full };
      },
      rename(id, raw) {
        const name = normalName(raw);
        if (!name || get().players.some((p) => p.id !== id && key(p.name) === key(name))) return false;
        const edit = (list: Player[]) => list.map((p) => (p.id === id ? { ...p, name } : p));
        set((s) => ({ players: edit(s.players), known: edit(s.known), groups: s.groups.map((g) => ({ ...g, players: edit(g.players) })) }));
        return true;
      },
      setAvatar(id, avatar) {
        const edit = (list: Player[]) => list.map((p) => (p.id === id ? { ...p, avatar } : p));
        set((s) => ({ players: edit(s.players), known: edit(s.known), groups: s.groups.map((g) => ({ ...g, players: edit(g.players) })) }));
      },
      remove: (id) => set((s) => ({ players: s.players.filter((p) => p.id !== id) })),
      move: (id, to) =>
        set((s) => {
          const from = s.players.findIndex((p) => p.id === id);
          if (from < 0) return s;
          const players = [...s.players];
          const [p] = players.splice(from, 1);
          players.splice(Math.max(0, Math.min(players.length, to)), 0, p!);
          return { players };
        }),
      clear: () => set({ players: [], groupId: null }),
      saveGroup: (raw) =>
        set((s) => {
          const name = raw.trim().slice(0, 24) || `Turma ${s.groups.length + 1}`;
          const same = s.groups.find((g) => key(g.name) === key(name));
          const group = { id: same?.id ?? uid(), name, players: s.players };
          return { groupId: group.id, groups: same ? s.groups.map((g) => (g.id === same.id ? group : g)) : [group, ...s.groups] };
        }),
      loadGroup: (id) =>
        set((s) => {
          const g = s.groups.find((x) => x.id === id);
          return g ? { players: g.players, groupId: id } : s;
        }),
      renameGroup: (id, name) => set((s) => ({ groups: s.groups.map((g) => (g.id === id && name.trim() ? { ...g, name: name.trim().slice(0, 24) } : g)) })),
      deleteGroup: (id) => set((s) => ({ groups: s.groups.filter((g) => g.id !== id), groupId: s.groupId === id ? null : s.groupId })),
    }),
    persisted<RosterState, RosterData>('turma', 1, {}, (s) => ({ players: s.players, groupId: s.groupId, groups: s.groups, known: s.known })),
  ),
);

/** Grupo salvo em jogo agora. */
export function currentCrew(): { id: string; name: string } | null {
  const { groupId, groups } = useRoster.getState();
  const g = groups.find((x) => x.id === groupId);
  return g ? { id: g.id, name: g.name } : null;
}
