import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { Face } from '../../ui/art/Face';
import { Btn } from '../../ui/components/basics';
import { Icon } from '../../ui/components/Icon';
import { BigClock, Countdown, now, Stage, Strip, Turn } from '../../ui/game/kit';
import { allowTilt, mustAllow, useTilt, type Side } from '../../ui/game/tilt';
import { nameOf, playerOf, plural } from '../engine-kit';
import type { Play } from '../types';
import { canSkip, close, current, fix, go, hit, hits, howLong, isRace, nextUp, settle, shown, skip, thisTurn, timeUp, type QuemSouState } from './engine';

type P = { game: QuemSouState; play: Play<QuemSouState> };

const parked = (g: QuemSouState) => g.options.hold === 'parado';
const tilts = (g: QuemSouState) => isRace(g) && !parked(g) && g.options.tilt;

export function View({ game, play }: P) {
  const [counting, setCounting] = useState(false);
  const next = game.stage === 'vez' ? current(game) : game.stage === 'fimVez' ? nextUp(game) : null;
  const start = async () => {
    if (tilts(game)) await allowTilt();
    setCounting(true);
  };
  if (counting && next) {
    const name = nameOf(game, next);
    return (
      <Stage g={game} title={name} fit>
        <Countdown needed text={parked(game) ? `${name} de costas, tela para a roda` : 'Celular na testa, tela para a roda'} onDone={() => { setCounting(false); play((g) => go(g, now())); }} />
      </Stage>
    );
  }
  if (game.stage === 'vez') return <First game={game} onStart={start} />;
  if (game.stage === 'fimVez') return <Round game={game} play={play} next={next} onStart={start} />;
  return isRace(game) ? <Race game={game} play={play} /> : <Solo game={game} play={play} />;
}

/** O nome virado para a roda, no maior tamanho que cabe no cartão sem partir palavra. Refaz a conta se o celular girar. */
function Badge({ text }: { text: string }) {
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = card.current!;
    const name = el.firstElementChild as HTMLElement;
    const fit = () => {
      const pad = getComputedStyle(el);
      const w = el.clientWidth - 2 * parseFloat(pad.paddingLeft), h = el.clientHeight - 2 * parseFloat(pad.paddingTop);
      if (w <= 0 || h <= 0) return;
      let min = 20, max = 240;
      while (max - min > 1) {
        const size = (min + max) / 2;
        name.style.fontSize = `${size}px`;
        if (name.scrollWidth <= w && name.offsetHeight <= h) min = size;
        else max = size;
      }
      name.style.fontSize = `${min}px`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [text]);
  return <motion.div key={text} ref={card} className="badge p-amarelo" initial={{ scale: 0.86, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}><b>{text}</b></motion.div>;
}

const act = (g: QuemSouState) => (parked(g) ? 'vira de costas para o celular' : 'encosta o celular na testa');

function help(g: QuemSouState): string {
  if (!isRace(g)) return 'Pergunte em voz alta. A roda só responde sim ou não.';
  if (!tilts(g)) return `A roda dá dicas e toca na tela. São ${g.options.time} segundos.`;
  return `Acertou, tela para cima. Próximo, tela para baixo. São ${g.options.time} segundos.`;
}

const Board = ({ game, now: turn }: { game: QuemSouState; now: string }) => (
  <Strip
    label="Placar" players={game.order.map((id) => playerOf(game, id))} now={turn}
    value={(id) => { const q = game.quests[id]; return !q ? game.points[id] : q.done === null ? '' : q.done === 'acertou' ? howLong(q.ms) : 'não achou'; }}
  />
);

const nothing = () => {};

/** Aviso do pedido de acesso ao sensor. Só aparece em aparelho que ainda não respondeu, como o iPhone. */
function Permission({ game }: { game: QuemSouState }) {
  const live = useTilt(tilts(game), nothing);
  const [late, setLate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLate(true), 500);
    return () => clearTimeout(t);
  }, []);
  return late && !live && tilts(game) && mustAllow() ? <p className="center muted">Se o celular pedir acesso ao movimento, toque em Permitir.</p> : null;
}

function First({ game, onStart }: { game: QuemSouState; onStart: () => void }) {
  const p = playerOf(game, current(game));
  return (
    <Stage g={game} title="Quem sou eu?" fit foot={<Btn size="big" onClick={onStart}>Valendo</Btn>}>
      <Turn player={p} act={act(game)} help={help(game)} />
      <Permission game={game} />
    </Stage>
  );
}

function Race({ game, play }: P) {
  const [flash, setFlash] = useState<{ side: Side; n: number } | null>(null);
  const answer = (side: Side) => {
    if (side === 'baixo' && !canSkip(game)) return;
    // Quem joga está com o celular na testa: o som e a vibração são a resposta dele.
    if (side === 'cima') { sfx.hit(); buzz(90); } else { sfx.next(); buzz([30, 50, 30]); }
    setFlash((f) => ({ side, n: (f?.n ?? 0) + 1 }));
    play((g) => (g.stage !== 'jogo' ? g : side === 'cima' ? hit(g) : skip(g)));
  };
  const tilting = useTilt(tilts(game), answer);
  return (
    <Stage
      g={game} title={plural(hits(game), 'acerto', 'acertos')} fit
      foot={
        <div className="row race">
          <Btn size="big" kind="line" quiet disabled={!canSkip(game)} onClick={() => answer('baixo')}>Próximo</Btn>
          <Btn size="big" paper="verde" quiet onClick={() => answer('cima')}>Acertou</Btn>
        </div>
      }
    >
      <Badge text={shown(game).text} />
      {flash && <motion.div key={flash.n} className={`answered ${flash.side}`} aria-hidden="true" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.45, delay: 0.12 }}><b>{flash.side === 'cima' ? 'Acertou!' : 'Próximo'}</b></motion.div>}
      {game.clock && <BigClock clock={game.clock} onEnd={() => play((g) => (g.stage === 'jogo' ? timeUp(g, now()) : g))} />}
      {!tilting && <p className="center muted">Quem está na roda toca nos botões.</p>}
    </Stage>
  );
}

/** Uma por pessoa: só o nome. As perguntas são em voz alta, e nada delas passa pela tela. */
function Solo({ game, play }: P) {
  return (
    <Stage
      g={game} title={nameOf(game, current(game))} fit
      foot={
        <div className="row race">
          <Btn size="big" kind="line" quiet onClick={() => (sfx.next(), play((g) => settle(g, false, now())))}>Desistiu</Btn>
          <Btn size="big" paper="verde" quiet onClick={() => (sfx.hit(), play((g) => settle(g, true, now())))}>Acertou</Btn>
        </div>
      }
    >
      <Badge text={shown(game).text} />
      {game.clock && <BigClock clock={game.clock} onEnd={() => play((g) => (g.stage === 'jogo' ? timeUp(g, now()) : g))} />}
      <p className="center muted">Respondam em voz alta, só sim ou não.</p>
    </Stage>
  );
}

/** Como foi a vez e, no mesmo lugar, a largada da próxima. */
function Round({ game, play, next, onStart }: P & { next: string | null; onStart: () => void }) {
  const p = playerOf(game, current(game));
  const q = game.quests[p.id];
  const n = hits(game);
  const correct = (i: number, on: boolean) => { sfx.toggle(on); buzz(8); play((g) => fix(g, i)); };
  return (
    <Stage
      g={game} title={q ? (q.done === 'acertou' ? 'Descobriu!' : 'Não foi dessa vez') : 'Tempo!'}
      foot={next ? (
        <>
          <p className="center next-up">{parked(game) ? <><b>{nameOf(game, next)}</b> vira de costas</> : <>Passe para <b>{nameOf(game, next)}</b></>}</p>
          <Btn size="big" onClick={onStart}>Valendo</Btn>
        </>
      ) : <Btn size="big" onClick={() => play(close)}>Ver o resultado</Btn>}
    >
      <div className="stack lg">
        <div className="starter">
          <Face id={p.avatar} />
          <div><h2>{p.name}</h2><p>{q ? `era ${q.who.text}${q.done === 'acertou' ? `, em ${howLong(q.ms)}` : ''}` : n === 0 ? 'não descobriu nenhuma' : `descobriu ${n}`}</p></div>
        </div>
        {q ? (
          <button type="button" className="link" onClick={() => correct(0, q.done !== 'acertou')}>{q.done === 'acertou' ? 'Não valeu' : 'Valeu, descobriu'}</button>
        ) : (
          <div className="stack">
            <p className="muted">Marcou errado? Toque para corrigir.</p>
            <div className="ticks words" role="group" aria-label="O que saiu">
              {thisTurn(game).map((l, i) => <button key={i} type="button" aria-pressed={l.ok} onClick={() => correct(i, !l.ok)}><Icon name={l.ok ? 'certo' : 'fechar'} /><b>{l.text}</b></button>)}
            </div>
          </div>
        )}
        {next && <Board game={game} now={next} />}
      </div>
    </Stage>
  );
}

export function Recap({ game }: { game: QuemSouState }) {
  if (isRace(game)) return null;
  return (
    <section className="section">
      <h2>Quem era quem</h2>
      <ul>{game.order.map((id) => { const q = game.quests[id]!; return <li key={id} className="item"><span><b>{nameOf(game, id)}: {q.who.text}</b><span className="s">{q.done === 'acertou' ? `Descobriu em ${howLong(q.ms)}` : 'Não descobriu'}</span></span></li>; })}</ul>
    </section>
  );
}
