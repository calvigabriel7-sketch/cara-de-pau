import { useState } from 'react';
import { needsAnswer, seen } from '../../engine/match';
import { MODES } from '../../engine/modes';
import { alive } from '../../engine/outcome';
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
  // Da segunda rodada em diante, quem saiu não recebe pergunta.
  const live = alive(m);
  const at = live.indexOf(seat);
  const next = live[at + 1]?.player.name;
  const asks = needsAnswer(m);
  const answering = asks && ready;

  return (
    <Stage
      m={m} fit
      title={<span className="progress" role="progressbar" aria-label="Quem já viu" aria-valuemin={0} aria-valuemax={live.length} aria-valuenow={at}>{live.map((s, i) => <i key={s.player.id} className={i <= at ? 'on' : ''} />)}</span>}
      foot={
        <Btn disabled={!ready || (asks && !answer.trim())} onClick={() => play((x) => seen(x, asks ? answer : undefined))}>
          {next ? `Já vi, passar para ${next}` : 'Já vi, começar'}
        </Btn>
      }
    >
      <p className="only">{m.round > 1 && `Rodada ${m.round}, pergunta nova. `}Só <b>{seat.player.name}</b> olha agora.</p>
      <HoldCard player={seat.player} secret={seat.secret} paper={MODES[m.modeId].paper} compact={answering} onSeen={() => setReady(true)} />
      {answering && (
        <div style={{ marginTop: 14 }}>
          <AnswerField kind={m.content.answerKind ?? 'texto'} people={m.seats.map((s) => s.player)} value={answer} label="Sua resposta" onChange={setAnswer} />
        </div>
      )}
    </Stage>
  );
}
