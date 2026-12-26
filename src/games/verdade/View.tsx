import { useState } from 'react';
import { motion } from 'motion/react';
import { sfx } from '../../audio/sounds';
import { remaining, startClock } from '../../engine/clock';
import { useSettings } from '../../store/settings';
import { Btn } from '../../ui/components/basics';
import { PlayArt } from '../../ui/art/PlayArt';
import { Face } from '../../ui/art/Face';
import { BigClock, now, PlayCard, rng, Stage } from '../../ui/game/kit';
import { playerOf } from '../engine-kit';
import type { Play } from '../types';
import { another, current, draw, end, finishTurn, type VerdadeState } from './engine';

type P = { game: VerdadeState; play: Play<VerdadeState> };

export function View({ game, play }: P) {
  const p = playerOf(game, current(game));
  const { options: o } = game;
  const calm = !useSettings((s) => s.motion);
  const title = o.rounds > 0 ? `Volta ${game.lap} de ${o.rounds}` : `Volta ${game.lap}`;
  if (game.stage === 'vez')
    return (
      <Stage
        g={game} title={title} fit
        foot={
          <>
            {o.pick === 'escolhe' ? (
              <div className="row">
                <Btn size="big" paper="azul" onClick={() => play((g) => draw(g, rng, 'verdade'))}>Verdade</Btn>
                <Btn size="big" paper="vermelho" onClick={() => play((g) => draw(g, rng, 'desafio'))}>Desafio</Btn>
              </div>
            ) : <Btn size="big" onClick={() => play((g) => draw(g, rng))}>{o.pick === 'sorteio' ? 'Sortear' : 'Ver a carta'}</Btn>}
            {game.log.length > 0 && <button type="button" className="link" onClick={() => play(end)}>Terminar por aqui</button>}
          </>
        }
      >
        <div className="on-turn" key={`${game.lap}-${game.turn}`}>
          {o.shuffleOrder
            ? <motion.div className="bottle p-laranja" initial={{ rotate: -900 }} animate={{ rotate: 0 }} transition={{ duration: 0.9, ease: [0.15, 0.7, 0.2, 1] }}><PlayArt id="verdade" /></motion.div>
            : null}
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: o.shuffleOrder && !calm ? 0.75 : 0, type: 'spring', stiffness: 380, damping: 20 }} style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
            <Face id={p.avatar} />
            <h2>{p.name}</h2>
          </motion.div>
          <p className="act">{o.pick === 'escolhe' ? 'Verdade ou desafio?' : 'é a sua vez'}</p>
        </div>
      </Stage>
    );
  return <Open key={game.text} game={game} play={play} name={p.name} title={title} />;
}

function Open({ game, play, name, title }: P & { name: string; title: string }) {
  const dare = game.kind === 'desafio';
  const [over, setOver] = useState(() => game.clock !== null && remaining(game.clock, now()) <= 0);
  const waiting = game.clock !== null && game.clock.endsAt === null && !over;
  return (
    <Stage
      g={game} title={title}
      foot={
        <>
          {waiting
            ? <Btn size="big" onClick={() => play((g) => ({ ...g, clock: g.clock && startClock(g.clock, now()) }))}>Valendo</Btn>
            : <Btn size="big" paper="verde" quiet onClick={() => (sfx.toggle(true), play((g) => finishTurn(g, true, rng)))}>{dare ? 'Cumpriu' : 'Respondeu'}</Btn>}
          <div className="row">
            <Btn kind="line" size="slim" onClick={() => (sfx.page(), play((g) => another(g, rng)))}>{dare ? 'Outro desafio' : 'Outra pergunta'}</Btn>
            <Btn kind="line" size="slim" onClick={() => play((g) => finishTurn(g, false, rng))}>Passar a vez</Btn>
          </div>
        </>
      }
    >
      <div className="stack">
        <PlayCard kicker={`${dare ? 'Desafio' : 'Verdade'} para ${name}`} paper={dare ? 'vermelho' : 'azul'} text={game.text} />
        {game.clock && <BigClock clock={game.clock} onEnd={() => setOver(true)} />}
        {over && <p className="big-q center">Tempo!</p>}
      </div>
    </Stage>
  );
}

export function Recap({ game }: { game: VerdadeState }) {
  const done = game.log.filter((l) => l.done);
  if (!done.length) return null;
  return (
    <section className="section">
      <h2>O que rolou</h2>
      <ul>{done.map((l, i) => <li key={i} className="item"><span><b>{l.text}</b><span className="s">{playerOf(game, l.who).name}, {l.kind}</span></span></li>)}</ul>
    </section>
  );
}
