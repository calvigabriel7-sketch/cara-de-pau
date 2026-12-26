import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSource } from '../content';
import { begin, createMatch, matchProblem, type Supply } from '../engine/match';
import { deviceRng } from '../engine/rng';
import type { Match, ModeId } from '../engine/types';
import { useRecords } from './records';
import { currentCrew, useRoster } from './roster';
import { modeOptions, useSettings } from './settings';
import { persisted } from './storage';
import { MATCH_MIGRATIONS } from './upgrade';
import { useWords } from './words';

interface MatchData {
  match: Match | null;
}

interface MatchState extends MatchData {
  start: (mode: ModeId) => void;
  /** Aplica uma jogada do motor. Ao chegar no resultado, grava pontos e estatísticas uma única vez. */
  play: (move: (m: Match) => Match) => void;
  again: () => void;
  quit: () => void;
}

export function currentSource() {
  const { categories, adult } = useSettings.getState();
  return buildSource(categories, useWords.getState().categories, adult);
}

/** De onde sai a pergunta nova de cada rodada, sem repetir as recentes. */
export const supply = (): Supply => ({ source: currentSource(), recent: useRecords.getState().recent });

/** Motivo pelo qual o modo não pode começar agora, ou `null`. */
export const startProblem = (mode: ModeId, players: number) => matchProblem(mode, { optionsFor: modeOptions, source: currentSource() }, players);

export const useMatch = create<MatchState>()(
  persist(
    (set, get) => ({
      match: null,
      start(mode) {
        const records = useRecords.getState();
        const { match, special } = createMatch({
          mode,
          players: useRoster.getState().players,
          number: (records.session?.matches ?? 0) + 1,
          optionsFor: modeOptions,
          source: currentSource(),
          recent: records.recent,
          memory: records.memory,
          lastMode: records.lastMode,
          rng: deviceRng,
        });
        records.dealt(match, special);
        useSettings.getState().played(mode);
        set({ match });
      },
      play(move) {
        const before = get().match;
        if (!before) return;
        const after = move(before);
        if (after === before) return;
        set({ match: after });
        if (after.content.id !== before.content.id) useRecords.getState().renewed(after.content.id);
        if (after.stage === 'resultado' && before.stage !== 'resultado') useRecords.getState().finished(after, Date.now(), currentCrew());
      },
      again() {
        const m = get().match;
        if (!m) return;
        get().start(m.viaRoulette ? 'roleta' : m.modeId);
        // Mesmo jogo, mesmas regras: vai direto para a distribuição. Caos e Roleta mudam a cada vez.
        if (!m.viaRoulette && m.modeId !== 'caos') get().play(begin);
      },
      quit: () => set({ match: null }),
    }),
    persisted<MatchState, MatchData>('partida', 3, MATCH_MIGRATIONS, (s) => ({ match: s.match })),
  ),
);

export const matchInProgress = () => {
  const m = useMatch.getState().match;
  return m !== null && m.stage !== 'resultado';
};
