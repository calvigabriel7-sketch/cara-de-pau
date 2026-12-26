import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import type { Id } from '../../engine/types';
import { Btn } from '../../ui/components/basics';
import { Lives, PlayCard, Stage, Strip, Tick } from '../../ui/game/kit';
import type { Play } from '../types';
import { confess, end, inPlay, skip, total, type EuNuncaState } from './engine';

type P = { game: EuNuncaState; play: Play<EuNuncaState> };

export const View = (p: P) => <Phrase key={p.game.at} {...p} />;

function Phrase({ game, play }: P) {
  const [who, setWho] = useState<Id[]>([]);
  const { style } = game.options;
  const people = inPlay(game);
  const all = total(game);
  const out = game.players.filter((p) => !people.includes(p));
  return (
    <Stage
      g={game} title={all ? `Frase ${game.done + 1} de ${all}` : `Frase ${game.done + 1}`}
      foot={
        <>
          <Btn size="big" onClick={() => play((g) => confess(g, who))}>{style === 'livre' ? 'Próxima' : who.length === 0 ? 'Ninguém fez' : who.length === 1 ? '1 já fez' : `${who.length} já fizeram`}</Btn>
          <div className="row">
            <Btn kind="line" size="slim" onClick={() => (sfx.page(), play(skip))}>Pular</Btn>
            {game.done > 0 && <Btn kind="line" size="slim" onClick={() => play(end)}>Terminar</Btn>}
          </div>
        </>
      }
    >
      <div className="stack">
        <PlayCard paper="rosa" text={game.deck[game.at]!.text} />
        {style === 'livre' ? <p className="center muted">Quem já fez, levanta a mão. E conta.</p> : (
          <>
            <p className="muted">{style === 'dedos' ? 'Toque em quem já fez. Cada um perde um dedo.' : 'Toque em quem já fez.'}</p>
            <Tick label="Quem já fez" people={people} on={who} onToggle={(id) => setWho(who.includes(id) ? who.filter((x) => x !== id) : [...who, id])} />
          </>
        )}
        {style === 'dedos' && <Strip label="Dedos de cada um" players={[...people, ...out]} out={out.map((p) => p.id)} value={(id) => <Lives left={Math.max(0, game.fingers[id]! - (who.includes(id) ? 1 : 0))} total={game.options.fingers} />} />}
      </div>
    </Stage>
  );
}
