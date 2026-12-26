import { useMemo, useState } from 'react';
import { addStroke, currentPlayer, nextTurn, runClock, strokesThisTurn, undoStroke } from '../../engine/match';
import { remaining } from '../../engine/clock';
import type { Match } from '../../engine/types';
import { Face } from '../art/Face';
import { Btn, IconBtn } from '../components/basics';
import { MiniClock } from '../components/ClockView';
import { Gate } from '../components/People';
import { Board } from './Board';
import { inksOf, now, play, Reminder, rng, Stage } from './shared';

export const Draw = ({ m }: { m: Match }) => <OneTurn key={`${m.lap}-${m.turn}`} m={m} />;

function OneTurn({ m }: { m: Match }) {
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(() => m.clock !== null && remaining(m.clock, now()) <= 0);
  const p = currentPlayer(m);
  const inks = useMemo(() => inksOf(m), [m]);
  const used = strokesThisTurn(m);
  const limit = m.options.strokeLimit;
  const full = limit > 0 && used >= limit;
  const title = m.options.laps > 1 ? `Volta ${m.lap} de ${m.options.laps}` : 'Desenho';
  const next = <Btn disabled={used === 0 && !over} onClick={() => play((x) => nextTurn(x, rng, now()))}>Pronto</Btn>;

  if (!open)
    return (
      <Stage
        m={m} title={title} fit
        foot={<Btn onClick={() => { play((x) => runClock(x, now())); setOpen(true); }}>Desenhar</Btn>}
      >
        <Reminder m={m} />
        <Gate player={p} text="Acrescente só um pedaço. Não vale letra nem número." />
      </Stage>
    );

  return (
    <Stage m={m} title={title} fit foot={next}>
      <div className="draw-top">
        <span className="inked">{inks && <i style={{ background: inks[p.id] }} />}<Face id={p.avatar} /></span>
        <div style={{ minWidth: 0 }}>
          <b>{p.name}</b>
          <p className="left">{over ? 'Tempo! Passe adiante' : limit === 0 ? 'Traços livres' : full ? 'Acabaram os traços' : `${limit - used} ${limit - used === 1 ? 'traço' : 'traços'}`}</p>
        </div>
        <IconBtn icon="desfazer" label="Desfazer meu último traço" disabled={used === 0 || over} onClick={() => play(undoStroke)} />
      </div>
      <Board strokes={m.strokes} by={p.id} locked={over || full} inks={inks} label="Desenho da roda" onStroke={(pts) => play((x) => addStroke(x, { by: p.id, pts }))} />
      {m.clock && <div style={{ paddingTop: 10 }}><MiniClock clock={m.clock} onEnd={() => setOver(true)} /></div>}
    </Stage>
  );
}
