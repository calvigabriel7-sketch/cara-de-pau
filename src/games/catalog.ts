/** Fichas de tudo o que se joga e carregamento, sob demanda, dos jogos. */
import { MODES, type Paper } from '../engine/modes';
import { card as amigos } from './amigos/card';
import { card as cidade } from './cidade/card';
import { card as duvido } from './duvido/card';
import { card as escolha } from './escolha/card';
import { card as eununca } from './eununca/card';
import { isGame } from './families';
import { card as proibida } from './proibida/card';
import { card as provavel } from './provavel/card';
import { card as quemsou } from './quemsou/card';
import { card as sabendo } from './sabendo/card';
import { card as telefone } from './telefone/card';
import type { AnyCard, AnyModule, GameId, PlayId } from './types';
import { card as verdade } from './verdade/card';

const cards = { cidade, duvido, proibida, quemsou, telefone, eununca, verdade, provavel, escolha, amigos, sabendo };
export const GAMES = cards as unknown as Record<GameId, AnyCard>;

/** O que a coleção mostra de qualquer jogo, seja modo de impostor ou não. */
export interface Listing {
  id: PlayId;
  name: string;
  tagline: string;
  paper: Paper;
  min: number;
  max: number;
  minutes: [number, number];
  steps: string[];
  win: string;
  score: string;
}
/** Com `variant`, a ficha é a da modalidade: nome, regras e limites dela. */
export function listing(id: PlayId, variant?: string): Listing {
  if (!isGame(id)) return MODES[id];
  const v = variant ? GAMES[id].variants?.find((x) => x.id === variant) : undefined;
  return v ? { ...v, id } : GAMES[id];
}

const loaders: Record<GameId, () => Promise<{ default: unknown }>> = {
  cidade: () => import('./cidade'),
  duvido: () => import('./duvido'),
  proibida: () => import('./proibida'),
  quemsou: () => import('./quemsou'),
  telefone: () => import('./telefone'),
  eununca: () => import('./eununca'),
  verdade: () => import('./verdade'),
  provavel: () => import('./provavel'),
  escolha: () => import('./escolha'),
  amigos: () => import('./amigos'),
  sabendo: () => import('./sabendo'),
};

const loaded = new Map<GameId, AnyModule>();
export const gameModule = (id: GameId) => loaded.get(id);

/** Os arquivos já estão guardados no aparelho; aqui eles só entram na memória. */
export async function loadGame(id: GameId): Promise<AnyModule> {
  const ready = loaded.get(id);
  if (ready) return ready;
  const mod = (await loaders[id]()).default as AnyModule;
  loaded.set(id, mod);
  return mod;
}
