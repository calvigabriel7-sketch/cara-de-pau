import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { deviceRng } from '../engine/rng';
import { gameModule } from '../games/catalog';
import type { GameId, GameState } from '../games/types';
import { ownItems } from './own';
import { useRecords } from './records';
import { currentCrew, useRoster } from './roster';
import { gameOptions, nowPlaying, useSettings } from './settings';
import { persisted } from './storage';
import { GAME_MIGRATIONS } from './upgrade';

interface GameData {
  game: GameState | null;
}

interface GameStore extends GameData {
  /** O módulo do jogo precisa já estar na memória (`loadGame`). */
  start: (id: GameId) => void;
  /** Aplica uma jogada. Ao chegar no resultado, grava tudo uma única vez. */
  play: (move: (g: GameState) => GameState) => void;
  quit: () => void;
}

/** Motivo pelo qual o jogo não pode começar agora, ou `null`. */
export function gameProblem(id: GameId, players: number): string | null {
  const card = nowPlaying(id);
  if (players < card.min) return `${card.name} precisa de pelo menos ${card.min} pessoas.`;
  if (players > card.max) return `${card.name} aceita até ${card.max} pessoas.`;
  const mod = gameModule(id);
  return mod ? mod.problem({ options: gameOptions(id), custom: ownItems(id), adult: useSettings.getState().adult, players: useRoster.getState().players }) : null;
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => ({
      game: null,
      start(id) {
        const mod = gameModule(id);
        if (!mod) throw new Error('Jogo ainda não carregado');
        const records = useRecords.getState();
        const game = mod.create({
          players: useRoster.getState().players,
          options: gameOptions(id),
          number: (records.session?.matches ?? 0) + 1,
          recent: records.seen[id] ?? [],
          custom: ownItems(id),
          adult: useSettings.getState().adult,
          rng: deviceRng,
          before: get().game,
        });
        records.sawCards(id, game.used);
        useSettings.getState().played(id);
        set({ game });
      },
      play(move) {
        const before = get().game;
        if (!before) return;
        const after = move(before);
        if (after === before) return;
        set({ game: after });
        if (after.used.length > before.used.length) useRecords.getState().sawCards(after.game, after.used.slice(before.used.length));
        if (after.outcome && !before.outcome) useRecords.getState().finishedGame(after, Date.now(), currentCrew());
      },
      quit: () => set({ game: null }),
    }),
    persisted<GameStore, GameData>('jogo', 3, GAME_MIGRATIONS, (s) => ({ game: s.game })),
  ),
);
