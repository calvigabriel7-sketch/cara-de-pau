import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import { APP } from '../../config/app';
import { remaining } from '../../engine/clock';
import { Face } from '../../ui/art/Face';
import { Btn, IconBtn } from '../../ui/components/basics';
import { MiniClock } from '../../ui/components/ClockView';
import { HoldCard } from '../../ui/components/HoldCard';
import { toast } from '../../ui/components/toast';
import { now, Private, Stage } from '../../ui/game/kit';
import { Board, paint } from '../../ui/match/Board';
import { shareFile } from '../../ui/share';
import { nameOf, playerOf } from '../engine-kit';
import type { Play } from '../types';
import { addStroke, drawing, finish, holder, lastText, next, pass, phrase, rate, received, startDrawing, survivors, swap, undo, whisper, type Chain, type TelefoneState } from './engine';

type P = { game: TelefoneState; play: Play<TelefoneState> };

export function View({ game, play }: P) {
  const title = game.options.rounds > 1 ? `Rodada ${game.round} de ${game.options.rounds}` : 'Telefone sem fio';
  if (game.stage === 'mostra') return <Shown game={game} play={play} title={title} />;
  const p = playerOf(game, holder(game));
  if (game.stage === 'frase') return <First key={game.round} game={game} play={play} title={title} />;
  if (game.options.style === 'falado') return <Heard key={game.round} game={game} play={play} title={title} />;
  const step = `${game.links.length + 1} de ${game.order.length}`;
  return (
    <Private key={`${game.round}-${game.links.length}`} g={game} player={p} title={step} text={game.links.length === 0 ? 'Você lê a frase e desenha.' : drawing(game) ? 'Você lê e desenha. Sem letras.' : 'Você vê um desenho e escreve o que é.'}>
      {drawing(game) ? <Sketch game={game} play={play} step={step} /> : <Caption game={game} play={play} step={step} />}
    </Private>
  );
}
type T = P & { title: string };

/** Falado: a primeira pessoa segura para ler, e a frase corre de ouvido em ouvido. */
function First({ game, play, title }: T) {
  const [ready, setReady] = useState(false);
  const p = playerOf(game, holder(game));
  return (
    <Stage g={game} title={title} fit foot={<><Btn disabled={!ready} onClick={() => play(whisper)}>Decorei, vou cochichar</Btn><button type="button" className="link" onClick={() => (sfx.page(), setReady(false), play(swap))}>Outra frase</button></>}>
      <HoldCard key={phrase(game)} player={p} secret={{ role: '', kicker: 'Cochiche exatamente isto', main: phrase(game), note: 'Uma vez só no ouvido de quem está ao lado. Não vale repetir.' }} paper="lilas" onSeen={() => setReady(true)} />
    </Stage>
  );
}

function Heard({ game, play, title }: T) {
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  const last = playerOf(game, holder(game));
  if (!writing)
    return (
      <Stage g={game} title={title} foot={<Btn size="big" onClick={() => setWriting(true)}>Chegou em {last.name}</Btn>}>
        <div className="stack">
          <p className="big-q">Cochichem um por um, nesta ordem.</p>
          <ol className="line-up tall">{game.order.map((id) => { const p = playerOf(game, id); return <li key={id}><Face id={p.avatar} />{p.name}</li>; })}</ol>
        </div>
      </Stage>
    );
  return (
    <Stage g={game} title={last.name} foot={<Btn disabled={!text.trim()} onClick={() => play((g) => pass(g, text))}>Foi isso que chegou</Btn>}>
      <div className="stack">
        <p className="big-q">O que você ouviu?</p>
        <p className="muted">Diga em voz alta e escreva do jeito que chegou, mesmo sem sentido.</p>
        <textarea className="field" value={text} maxLength={160} aria-label="Frase que chegou" onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))} />
      </div>
    </Stage>
  );
}

function Sketch({ game, play, step }: P & { step: string }) {
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(() => game.clock !== null && remaining(game.clock, now()) <= 0);
  const from = received(game);
  const text = from.kind === 'texto' ? from.text : '';
  const by = holder(game);
  if (!started && !game.strokes.length)
    return (
      <Stage g={game} title={step} foot={<><Btn size="big" onClick={() => (play((g) => startDrawing(g, now())), setStarted(true))}>Desenhar</Btn>{game.links.length === 0 && <button type="button" className="link" onClick={() => (sfx.page(), play(swap))}>Outra frase</button>}</>}>
        <div className="stack">
          <p className="muted">Desenhe isto, sem letras nem números:</p>
          <p className="big-q">{text}</p>
        </div>
      </Stage>
    );
  return (
    <Stage g={game} title={step} fit foot={<Btn disabled={!game.strokes.length && !over} onClick={() => play((g) => pass(g))}>Pronto, passar</Btn>}>
      <div className="draw-top">
        <Face id={playerOf(game, by).avatar} />
        <p className="left" style={{ minWidth: 0 }}>{text}</p>
        <IconBtn icon="desfazer" label="Desfazer o último traço" disabled={!game.strokes.length || over} onClick={() => play(undo)} />
      </div>
      <Board strokes={game.strokes} by={by} locked={over} label="Seu desenho" onStroke={(pts) => play((g) => addStroke(g, pts))} />
      {game.clock && <div style={{ paddingTop: 10 }}><MiniClock clock={game.clock} onEnd={() => setOver(true)} /></div>}
    </Stage>
  );
}

function Caption({ game, play, step }: P & { step: string }) {
  const [text, setText] = useState('');
  const from = received(game);
  return (
    <Stage g={game} title={step} foot={<Btn disabled={!text.trim()} onClick={() => play((g) => pass(g, text))}>Pronto, passar</Btn>}>
      <div className="stack">
        <p className="big-q">Que frase é essa?</p>
        {from.kind === 'desenho' && <div className="paper-frame"><Board strokes={from.strokes} label="Desenho de quem veio antes" /></div>}
        <input className="field" value={text} maxLength={120} autoComplete="off" enterKeyHint="done" aria-label="O que o desenho mostra" placeholder="Escreva uma frase" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </div>
    </Stage>
  );
}

/** Do começo ao fim: a frase, cada elo e o que sobrou dela. */
function Story({ game, chain }: { game: TelefoneState; chain: Chain }) {
  const end = lastText(chain);
  const alive = survivors(chain.phrase, end);
  return (
    <div className="stack">
      <div className="wire p-lilas"><p className="muted-ink">Começou assim</p><p className="line">{chain.phrase.split(/\s+/).map((w, i) => <span key={i} className={alive[i] ? 'kept' : 'lost'}>{w} </span>)}</p></div>
      {chain.links.length > 1 && chain.links.map((l, i) => (
        <figure key={i} className="link-of">
          <figcaption><Face id={playerOf(game, l.by).avatar} />{nameOf(game, l.by)} {l.kind === 'desenho' ? 'desenhou' : 'entendeu'}</figcaption>
          {l.kind === 'desenho' ? <div className="paper-frame"><Board strokes={l.strokes} label={`Desenho de ${nameOf(game, l.by)}`} /></div> : <p className="line">{l.text}</p>}
        </figure>
      ))}
      <div className="wire p-amarelo"><p className="muted-ink">Chegou assim</p><p className="line">{end}</p></div>
      <p className="center muted">{rate(chain)}% das palavras sobreviveram.</p>
    </div>
  );
}

function Shown({ game, play, title }: T) {
  const last = game.round >= game.options.rounds;
  return (
    <Stage g={game} title={title} foot={<><Btn size="big" onClick={() => play(next)}>{last ? 'Terminar' : 'Próxima rodada'}</Btn>{!last && <button type="button" className="link" onClick={() => play(finish)}>Parar por aqui</button>}</>}>
      <Story game={game} chain={game.chains.at(-1)!} />
    </Stage>
  );
}

export function Recap({ game }: { game: TelefoneState }) {
  const [saving, setSaving] = useState(false);
  const save = async (c: Chain) => {
    setSaving(true);
    await saveChain(game, c).catch((e: Error) => toast(e.message));
    setSaving(false);
  };
  return (
    <>
      {game.chains.map((c, i) => (
        <section key={i} className="section">
          {game.chains.length > 1 && <h2>Rodada {i + 1}</h2>}
          <Story game={game} chain={c} />
          <Btn kind="line" size="slim" icon="baixar" disabled={saving} style={{ marginTop: 12 }} onClick={() => void save(c)}>Salvar imagem</Btn>
        </section>
      ))}
    </>
  );
}

/** Uma tira com a corrente inteira, para mandar no grupo. */
async function saveChain(game: TelefoneState, c: Chain) {
  const W = 900;
  const PAD = 48;
  const probe = document.createElement('canvas').getContext('2d')!;
  const wrap = (text: string, font: string) => {
    probe.font = font;
    const lines: string[] = [];
    for (const w of text.split(/\s+/)) {
      const last = lines.at(-1);
      if (last !== undefined && probe.measureText(`${last} ${w}`).width <= W - PAD * 2) lines[lines.length - 1] = `${last} ${w}`;
      else lines.push(w);
    }
    return lines;
  };
  const BIG = '900 58px Londrina';
  const SMALL = '600 30px Atkinson';
  type Piece = { height: number; draw: (g: CanvasRenderingContext2D, y: number) => void };
  const block = (label: string, text: string, color: string): Piece => {
    const lines = wrap(text, BIG);
    return { height: 92 + lines.length * 60, draw: (g, y) => {
      g.fillStyle = color;
      g.fillRect(0, y, W, 92 + lines.length * 60);
      g.fillStyle = '#140f0c';
      g.font = SMALL;
      g.fillText(label, PAD, y + 34);
      g.font = BIG;
      lines.forEach((l, i) => g.fillText(l, PAD, y + 92 + i * 60));
    } };
  };
  const side = W - PAD * 2;
  const sketch = (label: string, strokes: Parameters<typeof paint>[1]): Piece => ({ height: side + 100, draw: (g, y) => {
    g.fillStyle = '#fff8ea';
    g.fillRect(0, y, W, side + 100);
    g.fillStyle = '#140f0c';
    g.font = SMALL;
    g.fillText(label, PAD, y + 34);
    g.save();
    g.translate(PAD, y + 66);
    g.beginPath();
    g.rect(0, 0, side, side);
    g.clip();
    paint(g, strokes, side);
    g.restore();
  } });
  const pieces = [
    block('Começou assim', c.phrase, '#c4a5f2'),
    ...(c.links.length > 1 ? c.links.map((l) => (l.kind === 'desenho' ? sketch(`${nameOf(game, l.by)} desenhou`, l.strokes) : block(`${nameOf(game, l.by)} entendeu`, l.text, '#fff8ea'))) : []),
    block('Chegou assim', lastText(c), '#ffc92e'),
  ];
  const full = pieces.reduce((s, p) => s + p.height, 0) + 80;
  // Aparelhos antigos não criam imagens enormes: reduz a tira se a roda for grande.
  const k = Math.min(1, 12000 / full);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(full * k);
  const g = canvas.getContext('2d')!;
  g.scale(k, k);
  g.textBaseline = 'middle';
  g.fillStyle = '#10262b';
  g.fillRect(0, 0, W, full);
  let y = 0;
  for (const p of pieces) {
    p.draw(g, y);
    y += p.height;
  }
  g.fillStyle = '#fff6e2';
  g.font = '900 40px Londrina';
  g.fillText(APP.name, PAD, y + 42);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não deu para gerar a imagem.');
  await shareFile(blob, 'telefone-sem-fio.png');
}
