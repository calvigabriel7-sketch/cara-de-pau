/** A mesa: no máximo uma partida aberta, seja de impostor ou de outro jogo. */
import type { ModeId } from '../engine/types';
import { loadGame } from '../games/catalog';
import { isGame } from '../games/families';
import type { PlayId } from '../games/types';
import { gameProblem, useGame } from './game';
import { startProblem, useMatch } from './match';
import type { Route } from './nav';
import { useRoster } from './roster';

export interface OpenTable {
  id: PlayId;
  players: number;
  route: Route;
}

/** Partida em andamento, se houver. Resultado na tela não conta. */
export function useOpenTable(): OpenTable | null {
  const match = useMatch((s) => s.match);
  const game = useGame((s) => s.game);
  if (match && match.stage !== 'resultado') return { id: match.modeId, players: match.seats.length, route: { name: 'partida' } };
  if (game && !game.outcome) return { id: game.game, players: game.players.length, route: { name: 'jogo' } };
  return null;
}

export const playProblem = (id: PlayId, players = useRoster.getState().players.length) => (isGame(id) ? gameProblem(id, players) : startProblem(id as ModeId, players));

export function clearTable() {
  useMatch.getState().quit();
  useGame.getState().quit();
}

/** Começa uma partida nova e devolve a tela dela. Lança erro com a mensagem se não der. */
export async function startPlay(id: PlayId): Promise<Route> {
  if (isGame(id)) await loadGame(id);
  const problem = playProblem(id);
  if (problem) throw new Error(problem);
  if (isGame(id)) {
    useGame.getState().start(id);
    useMatch.getState().quit();
    return { name: 'jogo' };
  }
  useMatch.getState().start(id);
  useGame.getState().quit();
  return { name: 'partida' };
}
