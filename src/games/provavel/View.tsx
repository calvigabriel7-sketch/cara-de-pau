import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import type { Id } from '../../engine/types';
import { Face } from '../../ui/art/Face';
import { Btn } from '../../ui/components/basics';
import { PeoplePicker } from '../../ui/components/People';
import { Countdown, PlayCard, Private, Stage, Tick } from '../../ui/game/kit';
import { list, nameOf, places, playerOf } from '../engine-kit';
import type { Play } from '../types';
import { cast, finish, next, openVote, point, swap, total, voter, type ProvavelState } from './engine';

type P = { game: ProvavelState; play: Play<ProvavelState> };

export function View({ game, play }: P) {
  const title = `${Math.min(game.log.length + (game.stage === 'mostra' ? 0 : 1), total(game))} de ${total(game)}`;
  if (game.stage === 'pergunta') return <Ask key={game.at} game={game} play={play} title={title} />;
  if (game.stage === 'mostra') return <Shown game={game} play={play} title={title} />;
  if (game.options.vote === 'dedo') return <Pointed game={game} play={play} title={title} />;
  const p = voter(game)!;
  return (
    <Private key={p.id} g={game} player={p} title={title} text="Só você vota agora.">
      <Secret game={game} play={play} title={title} by={p.id} />
    </Private>
  );
}

type T = P & { title: string };
const text = (g: ProvavelState) => g.deck[g.at]!.text;

function Ask({ game, play, title }: T) {
  const [counting, setCounting] = useState(false);
  const finger = game.options.vote === 'dedo';
  if (counting) return <Stage g={game} title={title} fit><Countdown text={text(game)} onDone={() => play(openVote)} /></Stage>;
  return (
    <Stage
      g={game} title={title}
      foot={
        <>
          <Btn size="big" onClick={() => (finger ? setCounting(true) : play(openVote))}>{finger ? 'Contar até três' : 'Votar em segredo'}</Btn>
          <div className="row">
            <Btn kind="line" size="slim" onClick={() => (sfx.page(), play(swap))}>Trocar</Btn>
            {game.log.length > 0 && <Btn kind="line" size="slim" onClick={() => play(finish)}>Terminar</Btn>}
          </div>
        </>
      }
    >
      <div className="stack">
        <PlayCard paper="lilas" text={text(game)} />
        {finger && <p className="center muted">Leia em voz alta. No fim da contagem, todo mundo aponta junto.</p>}
      </div>
    </Stage>
  );
}

function Pointed({ game, play, title }: T) {
  const [on, setOn] = useState<Id[]>([]);
  return (
    <Stage g={game} title={title} foot={<Btn size="big" onClick={() => play((g) => point(g, on))}>{on.length ? 'É isso' : 'Não deu maioria'}</Btn>}>
      <div className="stack">
        <p className="big-q">Aponta! Quem recebeu mais dedos?</p>
        <p className="muted">{text(game)}</p>
        <Tick label="Mais apontados" people={game.players} on={on} onToggle={(id) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id])} />
      </div>
    </Stage>
  );
}

function Secret({ game, play, title, by }: T & { by: Id }) {
  const [target, setTarget] = useState<Id | null>(null);
  return (
    <Stage g={game} title={nameOf(game, by)} foot={<Btn disabled={!target} onClick={() => play((g) => cast(g, by, target!))}>Votar e passar</Btn>}>
      <div className="stack">
        <p className="big-q">{text(game)}</p>
        <PeoplePicker label={title} people={game.players} selected={target ? [target] : []} onToggle={setTarget} />
      </div>
    </Stage>
  );
}

function Shown({ game, play, title }: T) {
  const l = game.log.at(-1)!;
  const rows = places(Object.keys(l.counts), (id) => l.counts[id]!).flat().filter((id) => l.counts[id]! > 0);
  const last = game.log.length >= total(game) || game.at + 1 >= game.deck.length;
  return (
    <Stage g={game} title={title} foot={<Btn size="big" onClick={() => play(next)}>{last ? 'Ver a fama de cada um' : 'Próxima'}</Btn>}>
      <div className="stack lg">
        <p className="muted">{l.text}</p>
        {l.picked.length === 0 ? <p className="big-q">A roda não se entendeu.</p> : (
          <div className="verdict">
            <div className="crowned">{l.picked.slice(0, 4).map((id) => <Face key={id} id={playerOf(game, id).avatar} />)}</div>
            <h2 className={l.picked.length > 1 ? 'long' : ''}>{list(l.picked.map((id) => nameOf(game, id)))}</h2>
            <p>{l.picked.length > 1 ? 'dividiram a fama. Defendam-se.' : 'tem direito a trinta segundos de defesa.'}</p>
          </div>
        )}
        {rows.length > 0 && (
          <ul className="tally" aria-label="Votos">
            {rows.map((id) => (
              <li key={id} className={l.picked.includes(id) ? 'top' : ''}>
                <Face id={playerOf(game, id).avatar} />
                <div className="barra"><i style={{ transform: `scaleX(${l.counts[id]! / l.counts[rows[0]!]!})` }} /><span>{nameOf(game, id)}</span></div>
                <span className="q num">{l.counts[id]}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Stage>
  );
}

export function Recap({ game }: { game: ProvavelState }) {
  const fame = game.options.ranking ? places(game.players.map((p) => p.id), (id) => game.fame[id]!).flat() : [];
  return (
    <>
      {fame.length > 0 && (
        <ul className="rank loose" aria-label="Fama">
          {fame.map((id) => <li key={id}><Face id={playerOf(game, id).avatar} /><span className="nm">{nameOf(game, id)}</span><span className="pt num">{game.fame[id]}</span></li>)}
        </ul>
      )}
      <section className="section">
        <h2>As situações</h2>
        <ul>{game.log.map((l, i) => <li key={i} className="item"><span><b>{l.text}</b><span className="s">{l.picked.length ? list(l.picked.map((id) => nameOf(game, id))) : 'Sem acordo'}</span></span></li>)}</ul>
      </section>
    </>
  );
}
