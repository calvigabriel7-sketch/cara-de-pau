import { createContext, useContext, useState, type ReactNode } from 'react';
import { MODIFIERS } from '../../engine/modifiers';
import { MODES } from '../../engine/modes';
import { deviceRng } from '../../engine/rng';
import type { Match } from '../../engine/types';
import { useMatch } from '../../store/match';
import { IconBtn, Screen, Sheet } from '../components/basics';
import { Rules } from '../components/Rules';
import { inksFor, type Inks } from './Board';

/** Pede para sair da partida; quem confirma é a MatchScreen. */
/** Cor de cada um no desenho, quando a opção está ligada. */
export const inksOf = (m: Match): Inks | undefined => (m.options.inkColors ? inksFor(m.seats.map((s) => s.player.id)) : undefined);

export const ExitContext = createContext<() => void>(() => {});
export const useExit = () => useContext(ExitContext);

export const play = (move: (m: Match) => Match) => useMatch.getState().play(move);
export const rng = deviceRng;
export const now = () => Date.now();

/** Moldura das etapas: título, regras a um toque e o X de encerrar. Não há Voltar durante a partida. */
export function Stage({ m, title, foot, fit, children }: { m: Match; title: ReactNode; foot?: ReactNode; fit?: boolean; children: ReactNode }) {
  const exit = useContext(ExitContext);
  const [rules, setRules] = useState(false);
  return (
    <>
      <Screen
        title={title} onBack={null} foot={foot} {...(fit ? { fit } : {})}
        side={<><IconBtn icon="folhetos" label="Regras" onClick={() => setRules(true)} /><IconBtn icon="fechar" label="Encerrar a partida" onClick={exit} /></>}
      >
        {children}
      </Screen>
      {rules && (
        <Sheet title={MODES[m.modeId].name} onClose={() => setRules(false)}>
          <Modifiers m={m} />
          <Rules id={m.base} />
        </Sheet>
      )}
    </>
  );
}

export const Modifiers = ({ m }: { m: Match }) => (
  <>
    {m.modifiers.map((id) => (
      <div key={id} className="rule">
        <b>{MODIFIERS[id].name}</b>
        <p>{MODIFIERS[id].rule}</p>
        {id === 'dicaProibida' && m.content.forbidden && <p className="ban">{m.content.forbidden}</p>}
      </div>
    ))}
  </>
);

/** Lembrete de uma linha das regras especiais em vigor. */
export function Reminder({ m }: { m: Match }) {
  if (!m.modifiers.length) return null;
  const names = m.modifiers.filter((id) => id !== 'dicaProibida').map((id) => MODIFIERS[id].name);
  const banned = m.modifiers.includes('dicaProibida') ? m.content.forbidden : undefined;
  return (
    <p className="reminder">
      {names.join(', ')}
      {banned && <>{names.length > 0 && '. '}Proibido dizer <s>{banned}</s></>}
    </p>
  );
}
