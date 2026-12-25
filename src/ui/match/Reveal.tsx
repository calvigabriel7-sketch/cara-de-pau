import { useState } from 'react';
import { needsAnswer, seen } from '../../engine/match';
import { MODES } from '../../engine/modes';
import type { Match } from '../../engine/types';
import { Btn } from '../components/basics';
import { HoldCard } from '../components/HoldCard';
import { AnswerField } from './Answers';
import { play, Stage } from './shared';

/** Passa o celular de mão em mão. A `key` por jogador garante que nada do anterior sobre na tela. */
export const Reveal = ({ m }: { m: Match }) => <OnePerson key={m.revealIndex} m={m} />;

function OnePerson({ m }: { m: Match }) {
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState('');
  const seat = m.seats[m.revealIndex];
  if (!seat) return null;
  const last = m.revealIndex === m.seats.length - 1;
  const next = m.seats[m.revealIndex + 1]?.player.name;
  const asks = needsAnswer(m);
  const answering = asks && ready;

  return (
    <Stage
      m={m} fit
      title={<span className="progress" role="progressbar" aria-label="Quem já viu" aria-valuemin={0} aria-valuemax={m.seats.length} aria-valuenow={m.revealIndex}>{m.seats.map((s, i) => <i key={s.player.id} className={i <= m.revealIndex ? 'on' : ''} />)}</span>}
      foot={
        <Btn disabled={!ready || (asks && !answer.trim())} onClick={() => play((x) => seen(x, asks ? answer : undefined))}>
          {last ? 'Já vi, começar' : `Já vi, passar para ${next}`}
        </Btn>
      }
    >
      <p className="only">Só <b>{seat.player.name}</b> olha agora.</p>
      <HoldCard player={seat.player} secret={seat.secret} paper={MODES[m.modeId].paper} compact={answering} onSeen={() => setReady(true)} />
      {answering && (
        <div style={{ marginTop: 14 }}>
          <AnswerField kind={m.content.answerKind ?? 'texto'} people={m.seats.map((s) => s.player)} value={answer} label="Sua resposta" onChange={setAnswer} />
        </div>
      )}
    </Stage>
  );
}
