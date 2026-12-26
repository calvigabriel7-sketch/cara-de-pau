import { useState } from 'react';
import { motion } from 'motion/react';
import { sfx } from '../../audio/sounds';
import { Face } from '../../ui/art/Face';
import { Btn, Stepper } from '../../ui/components/basics';
import { Countdown, Private, Stage } from '../../ui/game/kit';
import { playerOf, plural } from '../engine-kit';
import type { Play } from '../types';
import { answer, finish, hands, majority, next, now, openVote, predicts, swap, total, voter, type EscolhaState, type Side } from './engine';

type P = { game: EscolhaState; play: Play<EscolhaState> };
type T = P & { title: string };

export function View({ game, play }: P) {
  const title = `${Math.min(game.log.length + (game.stage === 'mostra' ? 0 : 1), total(game))} de ${total(game)}`;
  if (game.stage === 'dilema') return <Dilemma key={game.at} game={game} play={play} title={title} />;
  if (game.stage === 'mostra') return <Shown game={game} play={play} title={title} />;
  if (game.options.vote === 'mao') return <Hands game={game} play={play} title={title} />;
  const p = voter(game)!;
  return <Private key={p.id} g={game} player={p} title={title} text="Só você escolhe agora."><Secret game={game} play={play} title={title} /></Private>;
}

/** As duas opções, uma contra a outra. Com `onPick`, dá para tocar. */
function Versus({ a, b, picked, onPick, label }: { a: string; b: string; picked?: Side | null; onPick?: (s: Side) => void; label?: string }) {
  const side = (s: Side, text: string, paper: string) =>
    onPick
      ? <button type="button" role="radio" aria-checked={picked === s} className={`side p-${paper}`} onClick={() => (sfx.tap(), onPick(s))}><span>{text}</span></button>
      : <motion.div className={`side p-${paper}`} initial={{ x: s === 'a' ? -60 : 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.22 }}><span>{text}</span></motion.div>;
  return <div className={`versus ${picked ? 'chosen' : ''}`} {...(onPick ? { role: 'radiogroup', 'aria-label': label } : {})}>{side('a', a, 'amarelo')}<i aria-hidden="true">ou</i>{side('b', b, 'azul')}</div>;
}

function Dilemma({ game, play, title }: T) {
  const [counting, setCounting] = useState(false);
  const { a, b } = now(game);
  const hand = game.options.vote === 'mao';
  if (counting) return <Stage g={game} title={title} fit><Countdown text="Mão direita para a de cima, esquerda para a de baixo" onDone={() => play(openVote)} /></Stage>;
  return (
    <Stage
      g={game} title={title} fit
      foot={
        <>
          <Btn size="big" onClick={() => (hand ? setCounting(true) : play(openVote))}>{hand ? 'Contar até três' : 'Escolher em segredo'}</Btn>
          <div className="row">
            <Btn kind="line" size="slim" onClick={() => (sfx.page(), play(swap))}>Trocar</Btn>
            {game.log.length > 0 && <Btn kind="line" size="slim" onClick={() => play(finish)}>Terminar</Btn>}
          </div>
        </>
      }
    >
      <p className="muted" style={{ marginBottom: 8 }}>O que você prefere?</p>
      <Versus a={a} b={b} />
    </Stage>
  );
}

function Secret({ game, play }: T) {
  const p = voter(game)!;
  const [mine, setMine] = useState<Side | null>(null);
  const [guessing, setGuessing] = useState(false);
  const [guess, setGuess] = useState<Side | null>(null);
  const { a, b } = now(game);
  const ask = predicts(game);
  if (guessing)
    return (
      <Stage g={game} title={p.name} fit foot={<Btn disabled={!guess} onClick={() => play((g) => answer(g, p.id, mine!, guess))}>Pronto, passar</Btn>}>
        <p className="big-q" style={{ marginBottom: 10 }}>E a maioria, vai de quê?</p>
        <Versus a={a} b={b} picked={guess} onPick={setGuess} label="Palpite da maioria" />
      </Stage>
    );
  return (
    <Stage g={game} title={p.name} fit foot={<Btn disabled={!mine} onClick={() => (ask ? setGuessing(true) : play((g) => answer(g, p.id, mine!)))}>{ask ? 'Agora o palpite' : 'Pronto, passar'}</Btn>}>
      <p className="big-q" style={{ marginBottom: 10 }}>Você prefere</p>
      <Versus a={a} b={b} picked={mine} onPick={setMine} label="A sua escolha" />
    </Stage>
  );
}

function Hands({ game, play, title }: T) {
  const n = game.players.length;
  const [a, setA] = useState(Math.floor(n / 2));
  const { a: left, b: right } = now(game);
  return (
    <Stage g={game} title={title} foot={<Btn size="big" onClick={() => play((g) => hands(g, a))}>Contei</Btn>}>
      <div className="stack">
        <p className="big-q">Quantas mãos para cada lado?</p>
        <div className="opt inline"><div><div className="lbl">{left}</div></div><Stepper value={a} min={0} max={n} label="Mãos na primeira opção" onChange={setA} /></div>
        <div className="opt inline"><div><div className="lbl">{right}</div></div><output className="big-n num">{n - a}</output></div>
      </div>
    </Stage>
  );
}

function Shown({ game, play, title }: T) {
  const l = game.log.at(-1)!;
  const n = l.count.a + l.count.b;
  const top = majority(l.count);
  const who = game.options.showWho && Object.keys(l.answers).length > 0;
  const last = game.log.length >= total(game) || game.at + 1 >= game.deck.length;
  const side = (s: Side, text: string, paper: string) => (
    <div className={`split ${top === s ? 'top' : ''}`}>
      <div className={`split-bar p-${paper}`}><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: l.count[s] / n }} transition={{ duration: 0.5, ease: 'easeOut' }} /><b>{text}</b><span className="num">{Math.round((l.count[s] / n) * 100)}%</span></div>
      {who && <p className="split-who">{game.players.filter((p) => l.answers[p.id]!.mine === s).map((p) => <span key={p.id}><Face id={p.avatar} />{p.name}</span>)}</p>}
    </div>
  );
  return (
    <Stage g={game} title={title} foot={<Btn size="big" onClick={() => play(next)}>{last ? 'Ver o resultado' : 'Próxima'}</Btn>}>
      <div className="stack lg">
        <h2 className="shout">{!top ? 'Rachou ao meio' : !l.count.a || !l.count.b ? 'Unânime' : 'A roda preferiu'}</h2>
        {side('a', l.a, 'amarelo')}
        {side('b', l.b, 'azul')}
        {predicts(game) && <p>{!top ? 'Sem maioria, ninguém pontua.' : l.hits.length ? `Acertaram o palpite: ${l.hits.map((id) => playerOf(game, id).name).join(', ')}.` : 'Ninguém acertou a maioria.'}</p>}
        <p className="muted">{top ? `${plural(Math.max(l.count.a, l.count.b), 'voto', 'votos')} contra ${Math.min(l.count.a, l.count.b)}. Quem perdeu, convença a roda.` : `${plural(l.count.a, 'voto', 'votos')} para cada lado. Agora se convençam.`}</p>
      </div>
    </Stage>
  );
}

export function Recap({ game }: { game: EscolhaState }) {
  return (
    <section className="section">
      <h2>As escolhas</h2>
      <ul>{game.log.map((l, i) => { const top = majority(l.count); return <li key={i} className="item"><span><b>{top ? l[top] : 'Empate'}</b><span className="s">{top ? `em vez de ${l[top === 'a' ? 'b' : 'a']}` : `${l.a} ou ${l.b}`}</span></span><span className="s num">{Math.max(l.count.a, l.count.b)} a {Math.min(l.count.a, l.count.b)}</span></li>; })}</ul>
    </section>
  );
}
