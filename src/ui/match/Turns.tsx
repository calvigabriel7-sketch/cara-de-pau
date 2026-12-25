import { useState } from 'react';
import { accuse, addTime, currentPlayer, emojiLaps, endInterrogation, endTurns, nextTurn, openVote, runClock, setEmojis, stopClock } from '../../engine/match';
import { BASE_MODES } from '../../engine/modes';
import { alive, seatOf } from '../../engine/outcome';
import type { Id, Match } from '../../engine/types';
import { Face } from '../art/Face';
import { Btn, Sheet } from '../components/basics';
import { ClockView, MiniClock } from '../components/ClockView';
import { Icon } from '../components/Icon';
import { PeoplePicker } from '../components/People';
import { toast } from '../components/toast';
import { now, play, Reminder, rng, Stage } from './shared';

/** Vezes curtas demais para começar sozinhas: a pessoa precisa dizer "valendo". */
const QUICK = 5;

export function advance(x: Match): Match {
  const next = nextTurn(x, rng, now());
  return next.stage === 'turnos' && next.options.turnTimer > QUICK ? runClock(next, now()) : next;
}

export function Turns({ m }: { m: Match }) {
  const [accusing, setAccusing] = useState(false);
  const p = currentPlayer(m);
  const { turn } = BASE_MODES[m.base];
  const emoji = m.modifiers.includes('emoji');
  const gesture = m.modifiers.includes('mimicaRelampago');
  const target = m.base === 'local' ? seatOf(m, m.targets[m.turn]!).player : null;
  const nextId = m.order[m.turn + 1];
  const lastTurn = !nextId && m.lap >= m.options.laps;
  const waiting = m.clock !== null && m.clock.endsAt === null && m.clock.left === m.clock.total;
  const chosen = emojiLaps(m, p.id)[m.lap - 1] ?? '';
  const title = m.options.laps > 1 ? `Volta ${m.lap} de ${m.options.laps}` : m.round > 1 ? `Rodada ${m.round}` : 'Uma volta';

  return (
    <Stage
      m={m} title={title} fit
      foot={
        <>
          {waiting ? (
            <Btn onClick={() => play((x) => runClock(x, now()))}>Valendo</Btn>
          ) : (
            <Btn disabled={emoji && !chosen} onClick={() => play(advance)}>{lastTurn ? 'Fim das dicas' : nextId ? `Próximo: ${seatOf(m, nextId).player.name}` : 'Próxima volta'}</Btn>
          )}
          <div className="row">
            {target && <Btn kind="line" size="slim" icon="acusar" onClick={() => setAccusing(true)}>Acusar</Btn>}
            <Btn kind="line" size="slim" onClick={() => play((x) => endTurns(x, rng, now()))}>Discutir já</Btn>
          </div>
        </>
      }
    >
      <Reminder m={m} />
      <div className="on-turn" key={`${m.lap}-${m.turn}`}>
        {target ? (
          <>
            <div className="asks">
              <div><Face id={p.avatar} /><b>{p.name}</b></div>
              <Icon name="seta" className="arrow" />
              <div><Face id={target.avatar} /><b>{target.name}</b></div>
            </div>
            <p className="act">{p.name} pergunta, {target.name} responde</p>
          </>
        ) : (
          <>
            {!emoji && <Face id={p.avatar} />}
            <h2>{p.name}</h2>
            <p className="act">{emoji ? 'escolhe até três emojis' : gesture ? 'faz um gesto' : turn.title}</p>
          </>
        )}
        {!emoji && <p className="muted">{gesture ? 'Um gesto curto, sem som e sem palavras.' : turn.help}</p>}
        {emoji && <EmojiPicker m={m} id={p.id} value={chosen} />}
      </div>
      {m.clock && <MiniClock clock={m.clock} />}
      {accusing && <Accuse m={m} onClose={() => setAccusing(false)} />}
    </Stage>
  );
}

const EMOJIS = [
  '😀', '😂', '😍', '😎', '😱', '😡', '😭', '😴', '🤢', '🤔', '🤫', '🥶', '🥵', '🤯', '🤑', '👻', '💀', '👽', '🤖', '💩',
  '👶', '👧', '👨', '👵', '👮', '👷', '👸', '🧙', '🕵️', '🧑‍🍳', '🧑‍🚀', '🧑‍⚕️', '👀', '👂', '👃', '👄', '💪', '🦵', '🖐️', '👍',
  '🐶', '🐱', '🐭', '🐰', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🦆', '🦉', '🐺', '🐴', '🦄', '🐝', '🦋', '🐢', '🐍', '🐙', '🦀', '🐟', '🐬', '🦈', '🐘', '🦒', '🦖',
  '🌵', '🌴', '🌳', '🌹', '🍄', '🌍', '🌙', '⭐', '☀️', '☁️', '🌧️', '⛈️', '❄️', '🌈', '🔥', '💧', '🌊', '💨',
  '🍎', '🍌', '🍉', '🍇', '🍓', '🍍', '🥑', '🌽', '🥕', '🍞', '🧀', '🥩', '🍗', '🍔', '🍟', '🍕', '🌭', '🍳', '🍚', '🍣', '🍝', '🎂', '🍫', '🍿', '🍦', '🍺', '🍷', '☕', '🥤', '🧉', '🧊', '🧂',
  '⚽', '🏀', '🏐', '🎾', '🏓', '🥊', '🏊', '🏄', '🚴', '🏃', '🏆', '🥇', '🎮', '🎲', '🎯', '🎣', '🎸', '🥁', '🎤', '🎧', '🎬', '🎨', '🎭', '📺', '📷',
  '🚗', '🚌', '🚕', '🚓', '🚑', '🚒', '🚜', '🏍️', '🚲', '✈️', '🚁', '🚀', '⛵', '🚢', '🚂', '⚓', '🏠', '🏢', '🏥', '🏫', '🏰', '⛪', '🏖️', '🏕️', '🏔️', '🏟️', '🎡',
  '📱', '💻', '⌨️', '🖨️', '💡', '🔋', '🔑', '🔒', '🔨', '🔧', '✂️', '📏', '📚', '✏️', '📦', '💊', '💉', '🌡️', '🚿', '🚽', '🛏️', '🛋️', '🪑', '🧹', '🧴', '🕯️', '⏰', '💰', '💳', '💎', '🎁', '🎈', '🎉', '👑', '👗', '👕', '👖', '👟', '👠', '🎩', '👓', '💍', '👜', '☂️',
  '❤️', '💔', '💋', '💤', '💢', '💥', '❓', '❗', '🚫', '⚠️', '♻️', '➕', '➖', '⬆️', '⬇️', '➡️', '⬅️', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🔊', '🎵',
];

function EmojiPicker({ m, id, value }: { m: Match; id: Id; value: string }) {
  // O separador permite contar emojis compostos (com cor de pele ou profissão) como um só.
  const list = value ? value.split(' ') : [];
  const save = (l: string[]) => play((x) => setEmojis(x, id, l.join(' ')));
  const past = m.order.concat(m.seats.map((s) => s.player.id)).filter((k, i, all) => all.indexOf(k) === i)
    .map((k) => [k, emojiLaps(m, k).slice(0, k === id ? m.lap - 1 : m.lap).filter(Boolean).map((l) => l.replaceAll(' ', '')).join('  ')] as const).filter(([, v]) => v);
  return (
    <>
      <p className="emoji-out" aria-live="polite">{list.join('')}</p>
      <button type="button" className="link" disabled={!list.length} onClick={() => save(list.slice(0, -1))}>Apagar último</button>
      {past.length > 0 && <p className="small emoji-log">{past.map(([k, v]) => `${seatOf(m, k).player.name} ${v}`).join('     ')}</p>}
      <div className="emoji-grid" role="group" aria-label="Emojis">
        {EMOJIS.map((e) => <button key={e} type="button" aria-label={e} onClick={() => (list.length < 3 ? save([...list, e]) : toast('São só três. Apague um para trocar.'))}>{e}</button>)}
      </div>
    </>
  );
}

/** Acusação direta: quem acusa, quem é acusado, e a roda diz se concorda. */
export function Accuse({ m, onClose }: { m: Match; onClose: () => void }) {
  const [by, setBy] = useState<Id | null>(null);
  const [target, setTarget] = useState<Id | null>(null);
  const people = alive(m).map((s) => s.player);
  const free = people.filter((p) => !m.accusers.includes(p.id));
  const name = (id: Id) => seatOf(m, id).player.name;
  if (!free.length) return <Sheet title="Sem acusações" onClose={onClose}><p>Todo mundo já usou a sua acusação nesta rodada.</p></Sheet>;
  const step = !by ? 'by' : !target ? 'target' : 'agree';
  return (
    <Sheet title={step === 'by' ? 'Quem acusa?' : step === 'target' ? `${name(by!)} acusa quem?` : `A roda acusa ${name(target!)}?`} onClose={onClose}>
      {step === 'by' && <PeoplePicker label="Quem acusa" people={free} selected={[]} onToggle={setBy} />}
      {step === 'target' && <PeoplePicker label="Quem é acusado" people={people.filter((p) => p.id !== by)} selected={[]} onToggle={setTarget} />}
      {step === 'agree' && (
        <>
          <p>Votem com a mão. Precisa de mais da metade. Se a acusação cair, {name(by!)} não acusa de novo nesta rodada.</p>
          <Btn onClick={() => play((x) => accuse(x, by!, target!, true))}>A maioria concorda</Btn>
          <Btn kind="line" onClick={() => (play((x) => accuse(x, by!, target!, false)), onClose())}>Não deu maioria</Btn>
        </>
      )}
    </Sheet>
  );
}

export function Interrogation({ m }: { m: Match }) {
  const p = seatOf(m, m.suspect!).player;
  return (
    <Stage m={m} title="Interrogatório" fit foot={<><Btn onClick={() => play((x) => endInterrogation(x, now()))}>Discutir</Btn><Btn kind="line" size="slim" onClick={() => play(openVote)}>Votar já</Btn></>}>
      <div className="on-turn">
        <Face id={p.avatar} />
        <h2>{p.name}</h2>
        <p className="act">responde a todo mundo</p>
        <p className="muted">Perguntem o que quiserem. Ninguém pode pedir para dizer o segredo.</p>
      </div>
      {m.clock && <Clocked m={m} />}
    </Stage>
  );
}

export function Clocked({ m }: { m: Match }) {
  const running = m.clock!.endsAt !== null;
  return <ClockView clock={m.clock!} onToggle={() => play((x) => (running ? stopClock(x, now()) : runClock(x, now())))} onAdd={() => play((x) => runClock(addTime(x, 30, now()), now()))} />;
}
