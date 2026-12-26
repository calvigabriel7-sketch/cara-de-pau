import { useMemo, useState } from 'react';
import { sfx } from '../../audio/sounds';
import { emojiLaps, openVote } from '../../engine/match';
import { BASE_MODES } from '../../engine/modes';
import { alive, seatOf } from '../../engine/outcome';
import type { Id, Match } from '../../engine/types';
import { Face } from '../art/Face';
import { Btn } from '../components/basics';
import { useRemaining } from '../components/ClockView';
import { AnswerList } from './Answers';
import { Board } from './Board';
import { inksOf, play, Reminder, Stage } from './shared';
import { Accuse, canAccuse, Clocked, turnHelp } from './Turns';

export function Discussion({ m }: { m: Match }) {
  const [accusing, setAccusing] = useState(false);
  const over = useRemaining(m.clock) <= 0 && m.clock !== null;
  const mode = BASE_MODES[m.base];
  const starter = seatOf(m, m.order[0]!).player;
  // Quando o app não conduz as vezes, as dicas acontecem aqui mesmo, em voz alta.
  const cluesHere = !m.options.guided && m.base !== 'pergunta' && !m.log.some((l) => l.number === m.round);
  const retry = m.log.some((l) => l.number === m.round && l.tally?.tie);
  const laps = m.options.laps;
  const help = turnHelp(m);
  const perTurn = m.options.cluesPerTurn;

  return (
    <Stage
      m={m} title={retry ? 'Deu empate' : m.round > 1 ? `Rodada ${m.round}` : 'Conversem'}
      foot={
        <>
          <Btn size="big" onClick={() => play(openVote)}>{mode.ballot === 'faccao' ? 'Marcar aliados' : 'Votar'}</Btn>
          {m.options.accusations && canAccuse(m) && <Btn kind="line" size="slim" icon="acusar" onClick={() => setAccusing(true)}>Acusar agora</Btn>}
        </>
      }
    >
      <div className="stack lg">
        {m.clock && <Clocked m={m} />}
        {over && <p className="big-q">Acabou o tempo. Hora de votar.</p>}
        <Reminder m={m} />
        {cluesHere ? (
          <>
            <div className="starter"><Face id={starter.avatar} /><div><h2>{starter.name}</h2><p>começa</p></div></div>
            <p>{m.options.shuffleOrder ? 'Sigam a ordem abaixo.' : 'Depois segue a roda.'} {laps === 1 ? 'Uma volta' : `${laps} voltas`}: {perTurn > 1 && mode.turn.many ? `${mode.turn.many(perTurn)} por vez. ${help}` : help.charAt(0).toLowerCase() + help.slice(1)} Aí conversem e votem.</p>
            {m.options.shuffleOrder && <ul className="line-up">{m.order.map((id) => { const p = seatOf(m, id).player; return <li key={id}><Face id={p.avatar} />{p.name}</li>; })}</ul>}
          </>
        ) : m.base !== 'desenho' && m.base !== 'pergunta' && <p className="big-q">{mode.ballot === 'faccao' ? 'Quem está do seu lado?' : m.base === 'sabedemais' ? 'Quem entende demais do assunto?' : 'Quem não combinou com o resto?'}</p>}
        {m.base === 'desenho' && <DrawingReview m={m} />}
        {m.base === 'pergunta' && <div className="stack">{m.options.hideQuestion ? <p className="big-q">Que pergunta era essa? E quem respondeu outra?</p> : <><p className="muted">A pergunta da maioria era</p><p className="big-q">{m.content.truth}</p></>}<AnswerList m={m} /></div>}
        {Object.keys(m.emojis).length > 0 && (
          <ul className="answers">
            {m.order.filter((id) => m.emojis[id]).map((id) => { const p = seatOf(m, id).player; return <li key={id}><Face id={p.avatar} /><div><p className="nm">{p.name}</p><p className="an emo">{emojiLaps(m, id).filter(Boolean).map((l, i) => <span key={i}>{l.replaceAll(' ', '')}</span>)}</p></div></li>; })}
          </ul>
        )}
        {alive(m).length < m.seats.length && <p className="muted">Fora da roda: {m.seats.filter((s) => !s.alive).map((s) => s.player.name).join(', ')}. Continuam {alive(m).length}.</p>}
      </div>
      {accusing && <Accuse m={m} onClose={() => setAccusing(false)} />}
    </Stage>
  );
}

/** Desenho pronto; tocar em um nome mostra só os traços daquela pessoa. */
export function DrawingReview({ m }: { m: Match }) {
  const [who, setWho] = useState<Id | null>(null);
  const inks = useMemo(() => inksOf(m), [m]);
  return (
    <div className="stack">
      <div className="paper-frame"><Board strokes={m.strokes} highlight={who} inks={inks} label="Desenho da roda" /></div>
      <p className="muted small">Toque em um nome para ver o que a pessoa desenhou.</p>
      <div className="choice">
        {m.seats.map(({ player: p }) => <button key={p.id} type="button" className="pick" aria-pressed={who === p.id} onClick={() => (sfx.tap(), setWho(who === p.id ? null : p.id))}>{inks && <i className="ink-dot" style={{ background: inks[p.id] }} />}{p.name}</button>)}
      </div>
    </div>
  );
}
