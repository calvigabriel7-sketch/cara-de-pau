import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import type { Id } from '../../engine/types';
import { Face } from '../../ui/art/Face';
import { Btn } from '../../ui/components/basics';
import { PlayCard, Private, Stage, Tick } from '../../ui/game/kit';
import { nameOf, playerOf } from '../engine-kit';
import type { Play } from '../types';
import { answerTruth, autoHits, guess, guesser, question, questionText, reveal, score, star, stop, swap, validNumber, type AmigosState } from './engine';

type P = { game: AmigosState; play: Play<AmigosState> };

export function View({ game, play }: P) {
  const p = playerOf(game, star(game));
  const title = `${game.at + 1} de ${game.stars.length}`;
  if (game.stage === 'segredo')
    return (
      <Private key={`s${game.at}`} g={game} player={p} title={title} text="A pergunta agora é sobre você. Só você responde.">
        <Truth key={game.card} game={game} play={play} />
      </Private>
    );
  if (game.stage === 'mostra') return <Shown key={game.at} game={game} play={play} title={title} />;
  if (game.options.answers === 'voz')
    return (
      <Stage g={game} title={title} foot={<Btn size="big" onClick={() => play(reveal)}>Todos já disseram</Btn>}>
        <div className="stack">
          <PlayCard paper="azul" text={questionText(game)} />
          {question(game).kind === 'multipla' && <ul className="facts">{question(game).choices.map((c) => <li key={c}>{c}</li>)}</ul>}
          <p className="center muted">Contem até três e digam juntos. {p.name} só ri.</p>
        </div>
      </Stage>
    );
  const by = guesser(game)!;
  return (
    <Private key={by.id} g={game} player={by} title={title} text={`O que ${p.name} respondeu? Só você palpita.`}>
      <Guess game={game} play={play} by={by.id} />
    </Private>
  );
}

/** Campo no formato que a pergunta pede. */
function Field({ game, value, onChange, label }: { game: AmigosState; value: string; onChange: (v: string) => void; label: string }) {
  const q = question(game);
  if (q.kind === 'multipla')
    return (
      <div className="answers-grid" role="radiogroup" aria-label={label}>
        {q.choices.map((c) => <button key={c} type="button" role="radio" aria-checked={value === c} onClick={() => (sfx.tap(), onChange(c))}>{c}</button>)}
      </div>
    );
  return (
    <input
      className="field" value={value} aria-label={label} maxLength={60} autoComplete="off" enterKeyHint="done"
      {...(q.kind === 'numero' ? { inputMode: 'numeric' as const, placeholder: 'Um número' } : { placeholder: 'Escreva curto' })}
      onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
}
const ready = (game: AmigosState, v: string) => v.trim() !== '' && (question(game).kind !== 'numero' || validNumber(v));

function Truth({ game, play }: P) {
  const [value, setValue] = useState('');
  return (
    <Stage
      g={game} title={nameOf(game, star(game))}
      foot={
        <>
          <Btn disabled={!ready(game, value)} onClick={() => play((g) => answerTruth(g, value))}>Guardar e passar</Btn>
          <Btn kind="line" size="slim" onClick={() => (sfx.page(), play(swap))}>Trocar de pergunta</Btn>
        </>
      }
    >
      <div className="stack">
        <p className="muted">Responda a verdade. Ninguém vê até o fim.</p>
        <p className="big-q">{questionText(game)}</p>
        <Field game={game} value={value} onChange={setValue} label="Sua resposta" />
        {game.log.length > 0 && <button type="button" className="link" onClick={() => play(stop)}>Terminar o jogo por aqui</button>}
      </div>
    </Stage>
  );
}

function Guess({ game, play, by }: P & { by: Id }) {
  const [value, setValue] = useState('');
  return (
    <Stage g={game} title={nameOf(game, by)} foot={<Btn disabled={!ready(game, value)} onClick={() => play((g) => guess(g, by, value))}>Guardar e passar</Btn>}>
      <div className="stack">
        <p className="muted">O que {nameOf(game, star(game))} respondeu?</p>
        <p className="big-q">{questionText(game)}</p>
        <Field game={game} value={value} onChange={setValue} label="Seu palpite" />
      </div>
    </Stage>
  );
}

function Shown({ game, play, title }: P & { title: string }) {
  const q = question(game);
  const me = playerOf(game, star(game));
  const typed = Object.keys(game.guesses).length > 0;
  const auto = typed && q.kind !== 'aberta';
  const [on, setOn] = useState<Id[]>(() => (typed ? autoHits(game) : []));
  const others = game.players.filter((p) => p.id !== me.id);
  const last = game.at + 1 >= game.stars.length;
  return (
    <Stage g={game} title={title} foot={<Btn size="big" onClick={() => play((g) => score(g, on))}>{last ? 'Ver quem conhece mais' : 'Próxima pergunta'}</Btn>}>
      <div className="stack lg">
        <div className="reveal-truth p-azul">
          <Face id={me.avatar} />
          <div><p>{questionText(game)}</p><b className={game.truth.length > 22 ? 'long' : ''}>{game.truth}</b></div>
        </div>
        {auto ? (
          <ul className="answers">
            {others.map((p) => (
              <li key={p.id} className={on.includes(p.id) ? 'hit' : ''}>
                <Face id={p.avatar} /><div><p className="nm">{p.name}{on.includes(p.id) && (q.kind === 'numero' ? ', mais perto' : ', acertou')}</p><p className="an">{game.guesses[p.id]}</p></div>
              </li>
            ))}
          </ul>
        ) : (
          <section className="section">
            <h2>Quem acertou?</h2>
            <p className="muted" style={{ marginBottom: 10 }}>{typed ? `${me.name} decide o que vale.` : 'Toque em quem disse certo.'}</p>
            {typed ? (
              <div className="judge">
                {others.map((p) => (
                  <button key={p.id} type="button" aria-pressed={on.includes(p.id)} onClick={() => (sfx.toggle(!on.includes(p.id)), setOn(on.includes(p.id) ? on.filter((x) => x !== p.id) : [...on, p.id]))}>
                    <Face id={p.avatar} /><span><small>{p.name}</small><b>{game.guesses[p.id]}</b></span>
                  </button>
                ))}
              </div>
            ) : <Tick label="Quem acertou" people={others} on={on} onToggle={(id) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id])} />}
          </section>
        )}
      </div>
    </Stage>
  );
}

export function Recap({ game }: { game: AmigosState }) {
  return (
    <section className="section">
      <h2>As respostas</h2>
      <ul>{game.log.map((l, i) => <li key={i} className="item"><span><b>{l.text}</b><span className="s">{l.truth}. {Object.keys(l.hits).length ? `Acertou: ${Object.keys(l.hits).map((id) => nameOf(game, id)).join(', ')}` : 'Ninguém acertou'}</span></span></li>)}</ul>
    </section>
  );
}
