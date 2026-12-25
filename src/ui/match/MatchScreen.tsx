import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { Match } from '../../engine/types';
import { keepAwake } from '../../pwa/wakelock';
import { useMatch } from '../../store/match';
import { guardBack, useNav } from '../../store/nav';
import { Btn, Sheet } from '../components/basics';
import { Mural, Register } from './Answers';
import { Briefing } from './Briefing';
import { Chance, Count } from './Count';
import { Discussion } from './Discussion';
import { Draw } from './Draw';
import { Result } from './Result';
import { Reveal } from './Reveal';
import { ExitContext } from './shared';
import { Interrogation, Turns } from './Turns';
import { Voting } from './Voting';

const STAGES: Record<Match['stage'], (p: { m: Match }) => ReactNode> = {
  regras: Briefing, revelacao: Reveal, registro: Register, mural: Mural, turnos: Turns, desenho: Draw,
  interrogatorio: Interrogation, discussao: Discussion, votacao: Voting, apuracao: Count, chance: Chance, resultado: Result,
};

export function MatchScreen() {
  const m = useMatch((s) => s.match);
  const { home, back } = useNav();
  const [leaving, setLeaving] = useState(false);
  const over = !m || m.stage === 'resultado';

  useEffect(keepAwake, []);
  useEffect(() => {
    if (over) return;
    return guardBack(() => (setLeaving(true), true));
  }, [over]);
  // Sem partida guardada não há o que mostrar aqui.
  useEffect(() => {
    if (!m) back();
  }, [m, back]);
  if (!m) return null;

  const Now = STAGES[m.stage];
  return (
    <ExitContext.Provider value={() => setLeaving(true)}>
      <motion.div key={`${m.id}-${m.stage}`} className="screen" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
        <Now m={m} />
      </motion.div>
      {leaving && !over && (
        <Sheet title="Parar a partida?" onClose={() => setLeaving(false)}>
          <p>Dá para voltar ao início e continuar depois, ou encerrar de vez. Encerrada antes do fim, ela não vale ponto.</p>
          <Btn onClick={() => setLeaving(false)}>Continuar jogando</Btn>
          <Btn kind="line" onClick={() => (setLeaving(false), home())}>Pausar e ir ao início</Btn>
          <Btn kind="danger" onClick={() => { setLeaving(false); home(); useMatch.getState().quit(); }}>Encerrar a partida</Btn>
        </Sheet>
      )}
    </ExitContext.Provider>
  );
}
