import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { sfx } from '../../audio/sounds';
import { begin } from '../../engine/match';
import { BASE_MODES, MODES } from '../../engine/modes';
import { impostorCount } from '../../engine/modes/shared';
import type { Match, ModeId } from '../../engine/types';
import { modeOptions, useSettings } from '../../store/settings';
import { ModeArt } from '../art/ModeArt';
import { Btn } from '../components/basics';
import { Modifiers, play, Stage } from './shared';

/** Quem está escondido, em uma frase, sem entregar o que a partida guarda em segredo. */
function hiddenLine(m: Match): string | null {
  const n = m.seats.length;
  const o = m.options;
  if (m.base === 'faccoes') return 'Duas facções, uma palavra para cada.';
  if (m.base === 'misterioso') return 'Quantos impostores? Ninguém sabe.';
  if (m.base === 'misturadas') {
    const count = (role: string) => m.seats.filter((s) => s.role === role).length;
    const [i, b] = [count('infiltrado'), count('blefador')];
    return [i && `${i} ${i === 1 ? 'infiltrado' : 'infiltrados'}`, b && `${b} ${b === 1 ? 'blefador' : 'blefadores'}`].filter(Boolean).join(' e ') + ` entre ${n} pessoas.`;
  }
  const top = impostorCount(n, o);
  if (o.secretCount && top > 1) return o.randomCount ? `De 1 a ${top} impostores entre ${n} pessoas.` : `Tem impostor entre ${n} pessoas. Quantos, só no fim.`;
  const c = m.seats.filter((s) => s.role !== 'comum').length;
  if (m.base === 'sabedemais') return `${c === 1 ? 'Uma pessoa sabe' : `${c} pessoas sabem`} demais, entre ${n}.`;
  return `${c === 1 ? '1 impostor' : `${c} impostores`} entre ${n} pessoas.`;
}

export function Briefing({ m }: { m: Match }) {
  const motionOn = useSettings((s) => s.motion);
  const [spinning, setSpinning] = useState(m.viaRoulette);
  const mode = MODES[m.modeId];
  const base = BASE_MODES[m.base];
  const chaos = m.modeId === 'caos';
  if (spinning) return <Roulette target={m.modeId} pool={modeOptions('roleta').rouletteModes} fast={!motionOn} onDone={() => setSpinning(false)} m={m} />;

  return (
    <Stage m={m} title={`Partida ${m.number}`} foot={<Btn paper={mode.paper} onClick={() => play(begin)}>Distribuir em segredo</Btn>}>
      <div className="stack">
        <div className={`brief p-${mode.paper}`}>
          <ModeArt mode={chaos ? m.base : m.modeId} />
          <div>
            {chaos && <p>Caos em cima de</p>}
            <h2>{chaos ? base.name : mode.name}</h2>
          </div>
        </div>
        {chaos && <Modifiers m={m} />}
        <ol className="steps" style={{ marginTop: 6 }}>{base.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p><b>{hiddenLine(m)}</b></p>
      </div>
    </Stage>
  );
}

const TICKS = 13;

function Roulette({ m, target, pool, fast, onDone }: { m: Match; target: ModeId; pool: ModeId[]; fast: boolean; onDone: () => void }) {
  // A sequência passa por outros modos e para no sorteado; quem sorteou foi o motor.
  const [reel] = useState(() => {
    const others = pool.filter((id) => id !== target);
    const from = others.length ? others : [target];
    return [...Array.from({ length: TICKS - 1 }, (_, i) => from[(i * 5 + m.number) % from.length]!), target];
  });
  const [i, setI] = useState(fast ? TICKS - 1 : 0);
  const done = i === TICKS - 1;
  useEffect(() => {
    if (done) {
      sfx.start();
      const t = setTimeout(onDone, fast ? 500 : 900);
      return () => clearTimeout(t);
    }
    sfx.spin();
    const t = setTimeout(() => setI(i + 1), 55 + i * i * 1.5);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  const mode = MODES[reel[i]!];
  return (
    <div className="screen">
      <button type="button" className="roulette" onClick={onDone} aria-label={done ? mode.name : 'Pular a animação'}>
        <motion.div key={i} className={`reel p-${mode.paper}`} initial={fast ? false : { y: -60, rotate: -3 }} animate={{ y: 0, rotate: done ? -2 : 0, scale: done ? 1.06 : 1 }} transition={{ duration: done ? 0.25 : 0.05 }}>
          <ModeArt mode={reel[i]!} />
          <h2>{mode.name}</h2>
        </motion.div>
      </button>
    </div>
  );
}
