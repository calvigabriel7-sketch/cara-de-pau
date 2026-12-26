import { useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { Face } from '../../ui/art/Face';
import { Btn } from '../../ui/components/basics';
import { BigClock, Countdown, now, Stage, Strip, Turn } from '../../ui/game/kit';
import { nameOf, playerOf } from '../engine-kit';
import type { Play } from '../types';
import { asked, canSkip, current, go, hit, left, nextPlayer, shown, skip, surrender, timeUp, tried, type QuemSouState } from './engine';

type P = { game: QuemSouState; play: Play<QuemSouState> };

export function View({ game, play }: P) {
  const testa = game.options.style === 'testa';
  if (game.stage === 'vez') return <Hand key={`${game.lap}-${game.turn}`} game={game} play={play} />;
  if (game.stage === 'fimVez') return <Round game={game} play={play} />;
  return testa ? <Race game={game} play={play} /> : <Quiz key={current(game)} game={game} play={play} />;
}

const size = (t: string) => (t.length <= 8 ? 'xl' : t.length <= 18 ? 'lg' : 'md');

/** O nome, enorme, virado para a roda. */
const Badge = ({ text }: { text: string }) => (
  <motion.div key={text} className="badge p-amarelo" initial={{ scale: 0.86, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}><b className={size(text)}>{text}</b></motion.div>
);

function Hand({ game, play }: P) {
  const p = playerOf(game, current(game));
  const [counting, setCounting] = useState(false);
  const testa = game.options.style === 'testa';
  const q = game.quests[p.id];
  if (counting) return <Stage g={game} title={p.name} fit><Countdown text="Celular na testa, tela para a roda" onDone={() => play((g) => go(g, now()))} /></Stage>;
  return (
    <Stage g={game} title={testa && game.options.laps > 1 ? `Volta ${game.lap} de ${game.options.laps}` : 'Quem sou eu?'} foot={<Btn size="big" onClick={() => setCounting(true)}>Está na testa</Btn>}>
      <Turn player={p} act="encosta o celular na testa" help={testa ? `A roda dá dicas. São ${game.options.time} segundos.` : q && q.asked > 0 ? `Já fez ${q.asked} ${q.asked === 1 ? 'pergunta' : 'perguntas'}.` : 'Pergunte, e a roda só responde sim ou não.'} />
      <Strip
        label="Placar" players={game.order.map((id) => playerOf(game, id))} now={p.id}
        out={testa ? [] : game.order.filter((id) => game.quests[id]!.done)}
        value={(id) => (testa ? game.points[id] : game.quests[id]!.done === 'acertou' ? 'achou' : game.quests[id]!.asked)}
      />
    </Stage>
  );
}

function Race({ game, play }: P) {
  return (
    <Stage
      g={game} title={`${game.hits.length} ${game.hits.length === 1 ? 'acerto' : 'acertos'}`} fit
      foot={
        <div className="row race">
          <Btn size="big" kind="line" quiet disabled={!canSkip(game)} onClick={() => (sfx.page(), play(skip))}>Pular</Btn>
          <Btn size="big" paper="verde" quiet onClick={() => (sfx.toggle(true), buzz(20), play(hit))}>Acertou</Btn>
        </div>
      }
    >
      <Badge text={shown(game).text} />
      {game.clock && <BigClock clock={game.clock} onEnd={() => play((g) => (g.stage === 'jogo' ? timeUp(g) : g))} />}
      <p className="center muted">Quem está na roda toca nos botões.</p>
    </Stage>
  );
}

function Round({ game, play }: P) {
  const p = playerOf(game, current(game));
  const last = game.turn + 1 >= game.order.length && game.lap >= game.options.laps;
  return (
    <Stage g={game} title="Tempo!" foot={<Btn size="big" onClick={() => play(nextPlayer)}>{last ? 'Ver o resultado' : 'Passar o celular'}</Btn>}>
      <div className="stack lg">
        <div className="starter"><Face id={p.avatar} /><div><h2>{p.name}</h2><p>{game.hits.length === 0 ? 'não descobriu nenhuma' : `descobriu ${game.hits.length}`}</p></div></div>
        {game.hits.length > 0 && <ul className="facts">{game.hits.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        {game.skipped.length > 0 && <p className="muted">Pulou: {game.skipped.join(', ')}.</p>}
      </div>
    </Stage>
  );
}

/** Só perguntas: quem segura não vê; a roda toca em sim ou não. */
function Quiz({ game, play }: P) {
  const p = playerOf(game, current(game));
  const q = game.quests[p.id]!;
  const rest = left(game);
  const [guessing, setGuessing] = useState(false);
  return (
    <Stage
      g={game} title={rest === null ? `Pergunta ${q.asked + 1}` : rest > 0 ? `${rest} ${rest === 1 ? 'pergunta' : 'perguntas'}` : 'Só o palpite'} fit
      foot={
        guessing || rest === 0 ? (
          <>
            <div className="row">
              <Btn size="big" paper="vermelho" quiet onClick={() => (sfx.toggle(false), setGuessing(false), play((g) => tried(g, false)))}>Errou</Btn>
              <Btn size="big" paper="verde" quiet onClick={() => (sfx.win(), play((g) => tried(g, true)))}>É isso!</Btn>
            </div>
            {rest !== 0 && <button type="button" className="link" onClick={() => setGuessing(false)}>Era só uma pergunta</button>}
          </>
        ) : (
          <>
            <div className="row">
              <Btn size="big" paper="laranja" quiet onClick={() => (sfx.toggle(false), play((g) => asked(g, false)))}>Não</Btn>
              <Btn size="big" paper="azul" quiet onClick={() => (sfx.toggle(true), play((g) => asked(g, true)))}>Sim</Btn>
            </div>
            <div className="row">
              <Btn kind="line" size="slim" onClick={() => setGuessing(true)}>Deu um palpite</Btn>
              <Btn kind="line" size="slim" onClick={() => play(surrender)}>Desistiu</Btn>
            </div>
          </>
        )
      }
    >
      <Badge text={shown(game).text} />
      <p className="center muted">{guessing || rest === 0 ? `${p.name} acertou quem é?` : `Respondam só sim ou não para ${p.name}.`}{game.options.tries > 0 && ` Palpites: ${game.options.tries - q.wrong}.`}</p>
    </Stage>
  );
}

export function Recap({ game }: { game: QuemSouState }) {
  if (game.options.style === 'testa') return null;
  return (
    <section className="section">
      <h2>Quem era quem</h2>
      <ul>{game.order.map((id) => { const q = game.quests[id]!; return <li key={id} className="item"><span><b>{nameOf(game, id)}: {q.who.text}</b><span className="s">{q.done === 'acertou' ? `Descobriu com ${q.asked} ${q.asked === 1 ? 'pergunta' : 'perguntas'}` : 'Não descobriu'}</span></span></li>; })}</ul>
    </section>
  );
}
