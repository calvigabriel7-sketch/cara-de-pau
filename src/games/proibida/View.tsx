import { useState } from 'react';
import { buzz, sfx } from '../../audio/sounds';
import { extendClock } from '../../engine/clock';
import type { Id } from '../../engine/types';
import { Btn, Confirm, Sheet } from '../../ui/components/basics';
import { HoldCard } from '../../ui/components/HoldCard';
import { PeoplePicker } from '../../ui/components/People';
import { BigClock, Lives, now, Private, Stage, Strip } from '../../ui/game/kit';
import { nameOf, playerOf } from '../engine-kit';
import type { Play } from '../types';
import { alive, catches, caught, checked, eliminates, finish, preyOf, secretOf, seen, type ProibidaState } from './engine';

type P = { game: ProibidaState; play: Play<ProibidaState> };

export function View({ game, play }: P) {
  if (game.stage !== 'segredo') return <Table game={game} play={play} />;
  const p = game.players[game.revealIndex]!;
  return <Card key={p.id} game={game} id={p.id} title={`${game.revealIndex + 1} de ${game.players.length}`} button={game.revealIndex + 1 < game.players.length ? 'Já vi, passar' : 'Já vi. Começar'} onDone={() => play((g) => seen(g, now()))} />;
}

/** O folheto com a palavra. Só avança depois de visto. */
function Card({ game, id, title, button, onDone }: { game: ProibidaState; id: Id; title: string; button: string; onDone: () => void }) {
  const [ready, setReady] = useState(false);
  return (
    <Stage g={game} title={title} fit foot={<Btn disabled={!ready} onClick={onDone}>{button}</Btn>}>
      <HoldCard player={playerOf(game, id)} secret={secretOf(game, id)} paper="laranja" onSeen={() => setReady(true)} />
    </Stage>
  );
}

function Table({ game, play }: P) {
  const [mode, setMode] = useState<null | 'pegou' | 'ver' | 'fim'>(null);
  const [looking, setLooking] = useState<Id | null>(null);
  const out = game.players.filter((p) => game.lives[p.id]! <= 0).map((p) => p.id);
  const people = alive(game);
  const over = () => play((g) => (g.stage === 'jogo' ? finish(g) : g));

  if (looking) {
    const p = playerOf(game, looking);
    return (
      <Private key={looking} g={game} player={p} title="Rever" text="Só você olha.">
        <Card game={game} id={looking} title={p.name} button="Já vi" onDone={() => (play((g) => checked(g, looking)), setLooking(null))} />
      </Private>
    );
  }
  return (
    <Stage
      g={game} title="Conversem"
      foot={
        <>
          <button type="button" className="doubt" onClick={() => { sfx.doubt(); buzz([60, 40, 120]); setMode('pegou'); }}><span>Peguei!</span><small>alguém disse a palavra</small></button>
          <Btn kind="line" size="slim" onClick={() => setMode('ver')}>Rever a minha palavra</Btn>
        </>
      }
    >
      <div className="stack lg">
        {game.clock && <BigClock clock={game.clock} onEnd={over} />}
        {game.stale.length > 0 && <p className="big-q">{game.stale.map((id) => nameOf(game, id)).join(' e ')}: {game.stale.length > 1 ? 'vejam' : 'veja'} a palavra nova.</p>}
        <p className="muted">Deixem o celular na mesa e sigam a festa. {game.options.style === 'cacada' ? 'Todo mundo está caçando alguém, e sendo caçado.' : 'Cada um foge da própria palavra. Fiquem de ouvido.'}</p>
        <Strip label="Quem está no jogo" players={[...people, ...game.players.filter((p) => out.includes(p.id))]} out={out} value={(id) => (eliminates(game.options) ? <Lives left={Math.max(0, game.lives[id]!)} total={game.options.lives} /> : catches(game, id))} />
        <div className="row">
          {game.clock && <Btn kind="line" size="slim" onClick={() => play((g) => ({ ...g, clock: g.clock && extendClock(g.clock, 300, now()) }))}>Mais 5 min</Btn>}
          <Btn kind="line" size="slim" onClick={() => setMode('fim')}>Encerrar e contar</Btn>
        </div>
      </div>
      {mode === 'pegou' && <Gotcha game={game} play={play} onClose={() => setMode(null)} />}
      {mode === 'ver' && <Sheet title="Quem quer rever?" onClose={() => setMode(null)}><PeoplePicker label="Quem quer rever" people={people} selected={[]} onToggle={(id) => (setMode(null), setLooking(id))} /></Sheet>}
      {mode === 'fim' && <Confirm title="Encerrar agora?" text="Vence quem estiver com mais pontos neste momento." yes="Encerrar" no="Continuar" danger={false} onClose={() => setMode(null)} onYes={over} />}
    </Stage>
  );
}

/** Quem pegou, quem falou, e a roda confirma. */
function Gotcha({ game, play, onClose }: P & { onClose: () => void }) {
  const [hunter, setHunter] = useState<Id | null>(null);
  const [victim, setVictim] = useState<Id | null>(null);
  const [word, setWord] = useState<string | null>(null);
  const hunt = game.options.style === 'cacada';
  const target = hunter && hunt ? preyOf(game, hunter) : victim;
  const words = target ? game.banned[target]!.map((w) => w.text) : [];
  const said = word ?? (words.length === 1 ? words[0]! : null);
  const people = alive(game);
  if (!hunter) return <Sheet title="Quem pegou?" onClose={onClose}><PeoplePicker label="Quem pegou" people={people} selected={[]} onToggle={setHunter} /></Sheet>;
  if (!target) return <Sheet title="Quem falou?" onClose={onClose}><p className="muted">A palavra da pessoa vai aparecer aqui. Se não era ela, a palavra muda e ninguém perde nada.</p><PeoplePicker label="Quem falou" people={people.filter((p) => p.id !== hunter)} selected={[]} onToggle={setVictim} /></Sheet>;
  if (!said) return <Sheet title="Qual delas?" onClose={onClose}><div className="choice">{words.map((w) => <button key={w} type="button" className="pick" onClick={() => setWord(w)}>{w}</button>)}</div></Sheet>;
  const done = (ok: boolean) => {
    (ok ? sfx.win : sfx.lose)();
    play((g) => caught(g, hunter, target, said, ok));
    onClose();
  };
  return (
    <Sheet title={`${nameOf(game, target)} disse?`} onClose={() => done(false)}>
      <p className="big-word">{said}</p>
      <p>A roda decide. {eliminates(game.options) ? `Se valeu, ${nameOf(game, target)} perde uma vida.` : `Se valeu, ponto para ${nameOf(game, hunter)}.`}</p>
      <div className="row"><Btn paper="vermelho" onClick={() => done(false)}>Não valeu</Btn><Btn paper="verde" onClick={() => done(true)}>Disse!</Btn></div>
    </Sheet>
  );
}

export function Recap({ game }: { game: ProibidaState }) {
  return (
    <section className="section">
      <h2>As palavras</h2>
      <ul>{game.players.map((p) => { const said = game.log.filter((l) => l.ok && l.victim === p.id).map((l) => l.word); return <li key={p.id} className="item"><span><b>{p.name}: {game.banned[p.id]!.map((w) => w.text).join(', ')}</b><span className="s">{said.length ? `Deixou escapar: ${said.join(', ')}` : 'Não escorregou'}</span></span></li>; })}</ul>
    </section>
  );
}
