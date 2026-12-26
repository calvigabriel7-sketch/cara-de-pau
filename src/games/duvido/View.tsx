import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { startClock } from '../../engine/clock';
import { Face } from '../../ui/art/Face';
import { Btn, Sheet } from '../../ui/components/basics';
import { useRemaining } from '../../ui/components/ClockView';
import { Icon } from '../../ui/components/Icon';
import { BigClock, Countdown, Lives, now, PlayCard, rng, Stage, Strip } from '../../ui/game/kit';
import { nameOf, playerOf } from '../engine-kit';
import type { Play } from '../types';
import { bid, canBid, canRaise, count, current, doubt, giveUp, go, lastBid, loserOf, minBid, overrule, question, settle, swap, timeout, type DuvidoState } from './engine';

type P = { game: DuvidoState; play: Play<DuvidoState> };

export function View({ game, play }: P) {
  switch (game.stage) {
    case 'apostas': return <Betting key={`${game.at}-${game.bids.length}`} game={game} play={play} />;
    case 'duvido': return <Clash game={game} play={play} />;
    case 'desafio': return <Proof game={game} play={play} />;
    default: return <Verdict game={game} play={play} />;
  }
}

const Table = ({ game, turn }: { game: DuvidoState; turn?: string }) => {
  const out = game.players.filter((p) => !game.order.includes(p.id)).map((p) => p.id);
  const ring = [...game.order.map((id) => playerOf(game, id)), ...game.players.filter((p) => out.includes(p.id))];
  return <Strip label="Quem está no jogo" players={ring} now={turn} out={out} {...(game.options.lives > 1 ? { value: (id: string) => <Lives left={game.lives[id]!} total={game.options.lives} /> } : {})} />;
};

function Betting({ game, play }: P) {
  const me = playerOf(game, current(game));
  const last = lastBid(game);
  const min = minBid(game);
  const raise = canRaise(game);
  const [value, setValue] = useState(min);
  // O tempo de decidir corre sozinho a cada vez.
  useEffect(() => {
    if (game.clock && game.clock.endsAt === null) play((g) => (g.clock ? { ...g, clock: startClock(g.clock, now()) } : g));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useRemaining(game.clock, () => play((g) => (g.stage === 'apostas' && g.bids.length === game.bids.length ? timeout(g) : g)), true);
  const set = (n: number) => (sfx.toggle(n > value), setValue(Math.max(min, game.options.cap ? Math.min(game.options.cap, n) : Math.min(999, n))));
  const quick = [1, 2, 5].map((d) => (last ? last.n + d : game.options.first + d - 1)).filter((n, i, all) => canBid(game, n) && all.indexOf(n) === i);

  return (
    <Stage
      g={game} title={`Pergunta ${game.log.length + 1}`}
      foot={
        <>
          {raise && <Btn size={last ? 'slim' : 'big'} {...(last ? { kind: 'line' as const } : {})} onClick={() => play((g) => bid(g, value))}>{last ? `Aumentar para ${value}` : `Apostar ${value}`}</Btn>}
          {last && (
            <button type="button" className="doubt" onClick={() => { sfx.doubt(); buzz([60, 40, 120]); play(doubt); }}>
              <span>Duvido!</span><small>{nameOf(game, last.by)} não cita {last.n}</small>
            </button>
          )}
        </>
      }
    >
      <div className="stack">
        <PlayCard paper="vermelho" text={question(game)} small={`Em ${game.options.time} segundos`} />
        {game.clock && <BigClock clock={game.clock} />}
        <div className="duel-line">
          <Face id={me.avatar} />
          <div><p className="muted">Vez de</p><h2>{me.name}</h2></div>
          {last && <div className="stake"><p className="muted">{nameOf(game, last.by)} disse</p><motion.b key={last.n} className="num" initial={{ scale: 1.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>{last.n}</motion.b></div>}
        </div>
        {raise ? (
          <div className="bidder">
            <button type="button" aria-label="Menos" disabled={value <= min} onClick={() => set(value - 1)}><Icon name="menos" /></button>
            <output className="num" aria-live="polite" aria-label="Sua aposta">{value}</output>
            <button type="button" aria-label="Mais" disabled={!canBid(game, value + 1)} onClick={() => set(value + 1)}><Icon name="mais" /></button>
            {last && quick.map((n) => <button key={n} type="button" className="jump" aria-label={`Apostar ${n}`} onClick={() => (sfx.tap(), setValue(n))}>+{n - last.n}</button>)}
          </div>
        ) : <p className="big-q">Chegou no limite de {game.options.cap}. Agora só resta duvidar.</p>}
        {!last && <button type="button" className="link" onClick={() => (sfx.page(), play(swap))}>Trocar de pergunta</button>}
        {game.bids.length > 1 && <p className="muted">Apostas: {game.bids.map((b) => `${nameOf(game, b.by)} ${b.n}`).join(', ')}</p>}
        <Table game={game} turn={me.id} />
      </div>
    </Stage>
  );
}

/** Um contra o outro, e a contagem para começar. */
function Clash({ game, play }: P) {
  const d = game.duel!;
  const [a, b] = [playerOf(game, d.doubter), playerOf(game, d.challenged)];
  const [counting, setCounting] = useState(false);
  if (counting) return <Stage g={game} title={b.name} fit><Countdown text={question(game)} onDone={() => play((g) => go(g, now()))} /></Stage>;
  return (
    <Stage g={game} title="Duvido!" fit foot={<Btn size="big" onClick={() => setCounting(true)}>Valendo</Btn>}>
      <div className="clash">
        <motion.div initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}><Face id={a.avatar} /><b>{a.name}</b><span>duvidou</span></motion.div>
        <motion.i initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.12, type: 'spring', stiffness: 420, damping: 14 }} aria-hidden="true"><Icon name="raio" /></motion.i>
        <motion.div initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}><Face id={b.avatar} /><b>{b.name}</b><span>vai ter que provar</span></motion.div>
      </div>
      <p className="big-q center">{question(game)}</p>
      <p className="center muted" style={{ marginTop: 10 }}>{b.name} precisa citar <b>{d.need}</b> em {game.options.time} segundos. A roda confere: repetida não vale.</p>
    </Stage>
  );
}

function Proof({ game, play }: P) {
  const d = game.duel!;
  const p = playerOf(game, d.challenged);
  const left = d.need - d.count;
  const over = useRemaining(game.clock, undefined, true) <= 0;
  return (
    <Stage
      g={game} title={p.name} fit
      foot={
        over ? (
          <Btn size="big" kind="danger" onClick={() => play(giveUp)}>Acabou o tempo</Btn>
        ) : (
          <div className="proof-foot">
            <Btn kind="line" quiet disabled={d.count === 0} aria-label="Tirar uma" onClick={() => (sfx.toggle(false), play((g) => count(g, -1)))}>-1</Btn>
            <Btn size="big" paper="verde" quiet onClick={() => (sfx.toggle(true), play((g) => count(g, 1)))}>Valeu, +1</Btn>
          </div>
        )
      }
    >
      <p className="big-q">{question(game)}</p>
      {game.clock && <BigClock clock={game.clock} />}
      <div className="counter">
        <motion.b key={d.count} className="num" initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 20 }} aria-live="polite">{d.count}</motion.b>
        <p>{over ? `Parou em ${d.count} de ${d.need}` : `${left === 1 ? 'Falta 1' : `Faltam ${left}`} de ${d.need}`}</p>
        <div className="goal" role="progressbar" aria-label="Respostas" aria-valuemin={0} aria-valuemax={d.need} aria-valuenow={d.count}><i style={{ transform: `scaleX(${d.count / d.need})` }} /></div>
      </div>
      {!over && <button type="button" className="link" onClick={() => play(giveUp)}>Desistiu</button>}
    </Stage>
  );
}

function Verdict({ game, play }: P) {
  const d = game.duel!;
  const [ask, setAsk] = useState(false);
  const lost = playerOf(game, loserOf(d));
  const left = game.lives[lost.id]! - 1;
  const last = left <= 0 && game.order.length === 2;
  useEffect(() => {
    (d.ok ? sfx.win : sfx.lose)();
    buzz(d.ok ? [50, 40, 120] : [220]);
  }, [d.ok]);
  return (
    <Stage
      g={game} title={d.ok ? 'Cumpriu' : 'Não cumpriu'} fit
      foot={<><Btn size="big" onClick={() => play((g) => settle(g, rng))}>{last ? 'Ver quem sobrou' : left <= 0 ? `Tchau, ${lost.name}` : 'Próxima pergunta'}</Btn><button type="button" className="link" onClick={() => setAsk(true)}>A roda discorda</button></>}
    >
      <div className="verdict" style={{ flex: 1, alignContent: 'center' }}>
        <p className="muted">{nameOf(game, d.challenged)} citou {d.count} de {d.need}</p>
        <motion.div initial={{ rotate: 0 }} animate={{ rotate: left <= 0 ? [0, -8, 8, -5, 0] : [0, -4, 4, 0] }} transition={{ duration: 0.5 }}><Face id={lost.avatar} /></motion.div>
        <h2>{lost.name}</h2>
        <motion.p key={String(d.ok)} className={`stamp p-${left <= 0 ? 'vermelho' : 'laranja'}`} initial={{ scale: 2.4, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 520, damping: 24, delay: 0.15 }}>
          {left <= 0 ? 'Fora do jogo' : 'Perde uma vida'}
        </motion.p>
        <p>{d.ok ? 'Duvidou de quem sabia.' : 'Prometeu mais do que podia.'}{left > 0 && ` ${left === 1 ? 'Resta 1 vida' : `Restam ${left} vidas`}.`}</p>
      </div>
      {ask && (
        <Sheet title="A roda decide" onClose={() => setAsk(false)}>
          <p>Teve repetida, errada ou alguém deixou de marcar? Votem com a mão: {nameOf(game, d.challenged)} conseguiu citar {d.need}?</p>
          <div className="row">
            <Btn paper="vermelho" onClick={() => (play((g) => overrule(g, false)), setAsk(false))}>Não conseguiu</Btn>
            <Btn paper="verde" onClick={() => (play((g) => overrule(g, true)), setAsk(false))}>Conseguiu</Btn>
          </div>
        </Sheet>
      )}
    </Stage>
  );
}

export function Recap({ game }: { game: DuvidoState }) {
  return (
    <section className="section">
      <h2>Desafios</h2>
      <ul>
        {game.log.map((l, i) => (
          <li key={i} className="item">
            <span><b>{l.question}</b><span className="s">{nameOf(game, l.challenged)} prometeu {l.need} e citou {l.count}. {nameOf(game, l.doubter)} duvidou.</span></span>
            <span className="s">{l.ok ? 'Cumpriu' : 'Furou'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
