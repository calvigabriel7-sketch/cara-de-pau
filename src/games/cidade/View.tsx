import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { extendClock, pauseClock, startClock } from '../../engine/clock';
import { NOBODY, type Id } from '../../engine/types';
import { allowedTargets, votesCast } from '../../engine/voting';
import { useSettings } from '../../store/settings';
import { Face } from '../../ui/art/Face';
import { Btn, Sheet } from '../../ui/components/basics';
import { ClockView } from '../../ui/components/ClockView';
import { HoldCard } from '../../ui/components/HoldCard';
import { Icon } from '../../ui/components/Icon';
import { PeoplePicker } from '../../ui/components/People';
import { toast } from '../../ui/components/toast';
import { BigClock, now, PlayCard, Private, rng, Stage, Strip } from '../../ui/game/kit';
import { list, nameOf, playerOf } from '../engine-kit';
import type { Play } from '../types';
import {
  act, addVote, after, aloud, answerOf, awakeNow, callAct, callDone, calls, calm, castVote, chooseHost, closeCount, follow, isOut, living, nightfall, openTurn, openVote,
  orderOf, playing, rest, roleOf, secretOf, seen, sleeper, tied, voter, wake, winnerSide, type CidadeState, type Night,
} from './engine';
import { AWAKE, ROLES } from './roles';
import { Sky } from './Sky';

type P = { game: CidadeState; play: Play<CidadeState> };

export function View({ game, play }: P) {
  switch (game.stage) {
    case 'narrador': return <PickHost game={game} play={play} />;
    case 'papeis': return <Roles key={game.revealIndex} game={game} play={play} />;
    case 'anoitece': return <Dusk game={game} play={play} />;
    case 'noite': return game.host ? <Call key={game.step} game={game} play={play} /> : <Sleep game={game} play={play} />;
    case 'amanhece': return <Dawn game={game} play={play} />;
    case 'dia': return <DayTalk game={game} play={play} />;
    case 'votacao': return <Vote game={game} play={play} />;
    default: return <Verdict key={game.days.length} game={game} play={play} />;
  }
}

function PickHost({ game, play }: P) {
  const [id, setId] = useState<Id | null>(null);
  return (
    <Stage g={game} title="Quem narra?" foot={<><Btn disabled={!id} onClick={() => play((g) => chooseHost(g, id, rng))}>{id ? `${nameOf(game, id)} conduz` : 'Escolha o narrador'}</Btn><button type="button" className="link" onClick={() => play((g) => chooseHost(g, null, rng))}>Sortear</button></>}>
      <div className="stack">
        <p className="muted">Quem narra não joga: segura o celular, chama os papéis e vê tudo.</p>
        <PeoplePicker label="Narrador" people={game.players} selected={id ? [id] : []} onToggle={setId} />
      </div>
    </Stage>
  );
}

function Roles({ game, play }: P) {
  const [ready, setReady] = useState(false);
  const people = playing(game);
  const p = people[game.revealIndex]!;
  const last = game.revealIndex + 1 >= people.length;
  return (
    <Stage g={game} title={`${game.revealIndex + 1} de ${people.length}`} fit foot={<Btn disabled={!ready} onClick={() => play(seen)}>{!last ? 'Já vi, passar' : game.host ? `Entregar a ${nameOf(game, game.host)}` : 'Já vi. Pode anoitecer'}</Btn>}>
      <HoldCard player={p} secret={secretOf(game, p.id)} paper="azul" onSeen={() => setReady(true)} />
    </Stage>
  );
}

function Dusk({ game, play }: P) {
  useEffect(() => {
    sfx.night();
    buzz([30, 60, 30]);
  }, []);
  return (
    <Stage g={game} title={`Noite ${game.night}`} fit foot={<><Btn size="big" onClick={() => play(nightfall)}>{game.host ? 'Todos de olhos fechados' : 'Começar a noite'}</Btn>{game.host && <HostSheet game={game} />}</>}>
      <Sky night />
      <h2 className="sky-title">A cidade dorme</h2>
      <p className="center">{game.host ? `${nameOf(game, game.host)}, diga: "A cidade dorme. Fechem os olhos."` : 'O celular passa por todos. Cada um escolhe alguém, até quem não tem poder. Nada de comentar.'}</p>
      {calm(game) && <p className="center muted">Primeira noite calma: ninguém será atacado.</p>}
    </Stage>
  );
}

/** A vez de cada um à noite: mesma tela, mesmos toques e mesmos sons para todos os papéis. */
function Sleep({ game, play }: P) {
  const p = playerOf(game, sleeper(game));
  return (
    <Private key={`${game.night}-${p.id}`} g={game} player={p} title={`Noite ${game.night}`} text="Só você olha. Os outros, de olhos fechados.">
      {game.told ? <Answer game={game} play={play} id={p.id} /> : <Act game={game} play={play} id={p.id} />}
    </Private>
  );
}

function Act({ game, play, id }: P & { id: Id }) {
  const [read, setRead] = useState(false);
  const [target, setTarget] = useState<Id | null>(null);
  useEffect(() => play((g) => (g.stage === 'noite' ? openTurn(g, now()) : g)), [play]);
  return (
    <Stage g={game} title={nameOf(game, id)} foot={<Btn disabled={!read || !target} onClick={() => play((g) => act(g, id, target))}>{!read ? 'Leia o folheto primeiro' : target ? 'Confirmar' : 'Escolha alguém'}</Btn>}>
      <div className="stack">
        {game.clock && <BigClock clock={game.clock} onEnd={() => play((g) => (g.stage === 'noite' && !g.told && sleeper(g) === id ? act(g, id, null) : g))} />}
        <HoldCard player={playerOf(game, id)} secret={orderOf(game, id)} paper="azul" compact onSeen={() => setRead(true)} />
        <PeoplePicker label="Escolha alguém" people={living(game)} selected={target ? [target] : []} onToggle={setTarget} />
      </div>
    </Stage>
  );
}

function Answer({ game, play, id }: P & { id: Id }) {
  const [read, setRead] = useState(false);
  const last = game.step + 1 >= living(game).length;
  return (
    <Stage g={game} title={nameOf(game, id)} fit foot={<Btn disabled={!read} onClick={() => play((g) => rest(g, rng))}>{last ? 'Já li. Pode amanhecer' : 'Já li, passar'}</Btn>}>
      <HoldCard player={playerOf(game, id)} secret={answerOf(game, id)} paper="azul" onSeen={() => setRead(true)} />
    </Stage>
  );
}

const SPEECH = {
  infiltrado: ['Infiltrados, acordem. Escolham quem a cidade perde.', 'Infiltrados, podem dormir.'],
  detetive: ['Detetive, acorde. Quem você investiga?', 'Detetive, pode dormir.'],
  fofoqueiro: ['Fofoqueiro, acorde. De quem é a fofoca?', 'Fofoqueiro, pode dormir.'],
  medico: ['Médico, acorde. Quem você protege?', 'Médico, pode dormir.'],
  guardiao: ['Guardião, acorde. Quem você guarda?', 'Guardião, pode dormir.'],
  bobo: ['', ''],
} as const;

/** Com narrador: o que dizer em voz alta e o que anotar. */
function Call({ game, play }: P) {
  const [target, setTarget] = useState<Id | null>(null);
  const c = calls(game)[game.step]!;
  const who = awakeNow(game, c);
  const chosen = who[0] ? (game.acts[who[0]] ?? null) : null;
  const idle = who.length === 0 || (c.role === 'infiltrado' && calm(game));
  const people = living(game).filter((p) => (c.role === 'infiltrado' ? !who.includes(p.id) : c.role === 'medico' ? (game.options.selfHeal || p.id !== who[0]) && game.healed[who[0] ?? ''] !== p.id : p.id !== who[0]));
  const last = game.step + 1 >= calls(game).length;
  if (game.told) {
    const sign = chosen && c.role === 'detetive' ? (roleOf(game, chosen) === 'infiltrado' ? 'é infiltrado' : 'não é infiltrado') : chosen && c.role === 'fofoqueiro' ? (AWAKE.includes(roleOf(game, chosen)) ? 'tem poder' : 'dorme a noite toda') : null;
    return (
      <Stage g={game} title={`Noite ${game.night}`} foot={<Btn onClick={() => play((g) => callDone(g, rng))}>{last ? 'Amanhecer' : 'Próxima chamada'}</Btn>}>
        <div className="stack">
          {sign && <div className="truth"><p className="muted">Mostre com um gesto</p><p className="t long">{nameOf(game, chosen!)} {sign}</p></div>}
          <PlayCard paper="azul" kicker="Diga em voz alta" text={SPEECH[c.role][1]} />
        </div>
      </Stage>
    );
  }
  return (
    <Stage
      g={game} title={`Noite ${game.night}`}
      foot={<><Btn disabled={!idle && !target} onClick={() => play((g) => callAct(g, idle ? null : target))}>{idle ? 'Esperar um pouco e seguir' : target ? 'Anotar' : 'Quem escolheram?'}</Btn>{!idle && <button type="button" className="link" onClick={() => play((g) => callAct(g, null))}>Não escolheu ninguém</button>}</>}
    >
      <div className="stack">
        <PlayCard paper="azul" kicker="Diga em voz alta" text={c.role === 'infiltrado' && calm(game) ? 'Infiltrados, acordem e se reconheçam. Hoje ninguém ataca.' : SPEECH[c.role][0]} />
        <p className="muted">{who.length ? `Acorda: ${list(who.map((id) => nameOf(game, id)))}.` : 'Esse papel já saiu. Chame mesmo assim, para ninguém perceber.'}</p>
        {!idle && <PeoplePicker label="Escolhido" people={people} selected={target ? [target] : []} onToggle={setTarget} />}
      </div>
    </Stage>
  );
}

/** Só o narrador consulta quem é quem. */
function HostSheet({ game }: { game: CidadeState }) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  return (
    <>
      <button type="button" className="link" onClick={() => setStep(1)}>Ver os papéis</button>
      {step > 0 && (
        <Sheet title={step === 1 ? 'Só o narrador olha' : 'Quem é quem'} onClose={() => setStep(0)}>
          {step === 1 ? <><p>Vire o celular para {nameOf(game, game.host!)}.</p><Btn onClick={() => setStep(2)}>Mostrar</Btn></> : <Who game={game} />}
        </Sheet>
      )}
    </>
  );
}

const Who = ({ game }: { game: CidadeState }) => (
  <ul className="who">
    {playing(game).map((p) => (
      <li key={p.id} className={isOut(game, p.id) ? 'out' : ''}><Face id={p.avatar} /><b>{p.name}</b><span className={`tag p-${roleOf(game, p.id) === 'infiltrado' ? 'vermelho' : roleOf(game, p.id) === 'bobo' ? 'lilas' : 'branco'}`}>{ROLES[roleOf(game, p.id)].name}</span></li>
    ))}
  </ul>
);

function Dawn({ game, play }: P) {
  const n = game.nights.at(-1)!;
  const v = n.victim ? playerOf(game, n.victim) : null;
  const over = winnerSide(game) !== null;
  useEffect(() => {
    sfx.dawn();
    buzz(v ? [200] : [40, 60, 40]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Stage g={game} title={`Dia ${game.night}`} fit foot={<Btn size="big" onClick={() => play((g) => wake(g, now()))}>{over ? 'Ver o resultado' : 'Conversar'}</Btn>}>
      <Sky />
      <h2 className="sky-title">A cidade acorda</h2>
      {v ? (
        <div className="fallen">
          <motion.div initial={{ rotate: 0 }} animate={{ rotate: 82, y: 6 }} transition={{ delay: 0.5, type: 'spring', stiffness: 160, damping: 12 }}><Face id={v.avatar} /></motion.div>
          <p className="big-q">{v.name} não acordou.</p>
          <p className="muted">{game.options.reveal ? `Era ${ROLES[roleOf(game, v.id)].name.toLowerCase()}.` : 'O papel só aparece no fim.'} Quem sai não fala mais do jogo.</p>
        </div>
      ) : (
        <p className="big-q center">{n.saved ? 'Alguém foi atacado, mas sobreviveu.' : 'Ninguém foi atacado.'}</p>
      )}
    </Stage>
  );
}

function DayTalk({ game, play }: P) {
  const people = living(game);
  const out = game.out.map((o) => o.id);
  return (
    <Stage g={game} title={`Dia ${game.night}`} foot={<><Btn size="big" onClick={() => play((g) => openVote(g))}>Votar</Btn>{game.host && <HostSheet game={game} />}</>}>
      <div className="stack lg">
        <p className="big-q">Quem é o infiltrado?</p>
        {game.clock && <ClockView clock={game.clock} onAdd={() => play((g) => (g.clock ? { ...g, clock: extendClock(g.clock, 30, now()) } : g))} onToggle={() => play((g) => (g.clock ? { ...g, clock: g.clock.endsAt === null ? startClock(g.clock, now()) : pauseClock(g.clock, now()) } : g))} />}
        <p className="muted">Perguntem, acusem, inventem álibi. Contar o próprio papel vale, e mentir também.</p>
        <Strip label="Na cidade" players={[...people, ...out.map((id) => playerOf(game, id))]} out={out} />
      </div>
    </Stage>
  );
}

const targetName = (g: CidadeState, t: string) => (t === NOBODY ? 'Ninguém' : nameOf(g, t));

function Vote({ game, play }: P) {
  const v = game.vote!;
  const title = v.revote ? 'Desempate' : 'Votação';
  if (game.options.voting === 'digital') {
    const p = playerOf(game, voter(game)!);
    return <Private key={`${v.revote}-${p.id}`} g={game} player={p} title={title} text="Escolha sem deixar ninguém ver."><Ballot game={game} play={play} id={p.id} /></Private>;
  }
  return game.options.voting === 'verbal' ? <Aloud game={game} play={play} title={title} /> : <Counting game={game} play={play} title={title} />;
}

/** Botão extra para poupar todo mundo. */
const Nobody = ({ on, onPick }: { on: boolean; onPick: () => void }) => <div className="declare"><button type="button" aria-pressed={on} onClick={() => (sfx.tap(), onPick())}>Ninguém</button></div>;

function Ballot({ game, play, id }: P & { id: Id }) {
  const [t, setT] = useState<string | null>(null);
  const v = game.vote!;
  const targets = allowedTargets(v, id, false);
  return (
    <Stage g={game} title={nameOf(game, id)} foot={<Btn disabled={!t} onClick={() => play((g) => castVote(g, id, t!))}>Confirmar</Btn>}>
      <div className="stack">
        <p className="big-q">Quem deixa a cidade?</p>
        <PeoplePicker label="Seu voto" people={targets.filter((x) => x !== NOBODY).map((x) => playerOf(game, x))} selected={t ? [t] : []} onToggle={setT} extra={targets.includes(NOBODY) && <Nobody on={t === NOBODY} onPick={() => setT(NOBODY)} />} />
      </div>
    </Stage>
  );
}

function Counting({ game, play, title }: P & { title: string }) {
  const v = game.vote!;
  const sum = votesCast(v);
  const max = Math.max(1, ...Object.values(v.counts));
  const add = (t: string) => {
    if (addVote(game, t, 1) === game) return toast(sum >= v.voters.length ? 'Todo mundo já votou. Tire um voto para trocar.' : `${targetName(game, t)} já tem o máximo de votos.`);
    sfx.tap();
    play((g) => addVote(g, t, 1));
  };
  return (
    <Stage g={game} title={title} foot={<Btn onClick={() => play(closeCount)}>{sum ? `Apurar ${sum} ${sum === 1 ? 'voto' : 'votos'}` : 'Ninguém votou'}</Btn>}>
      <div className="stack">
        <p className="muted">{v.revote ? 'Só entre quem empatou. ' : ''}Um por vez, cada um diz um nome. Toque no nome a cada voto.</p>
        <ul className="count" aria-label="Votos de cada pessoa">
          {[...v.candidates, ...v.declarations].map((t) => {
            const n = v.counts[t] ?? 0;
            const name = targetName(game, t);
            return (
              <li key={t}>
                <button type="button" className="less" disabled={!n} aria-label={`Tirar um voto: ${name}`} onClick={() => (sfx.toggle(false), play((g) => addVote(g, t, -1)))}><Icon name="menos" /></button>
                <button type="button" className="add" aria-label={`Voto em ${name}, ${n} até agora`} onClick={() => add(t)}>
                  <i style={{ transform: `scaleX(${n / max})` }} />
                  {t === NOBODY ? <Icon name="fechar" className="face" /> : <Face id={playerOf(game, t).avatar} />}
                  <b>{name}</b><span className="num">{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="muted center" aria-live="polite">{sum} de {v.voters.length} votos</p>
      </div>
    </Stage>
  );
}

function Aloud({ game, play, title }: P & { title: string }) {
  const [t, setT] = useState<Id | null>(null);
  return (
    <Stage g={game} title={title} foot={<><Btn disabled={!t} onClick={() => play((g) => aloud(g, t))}>{t ? `${nameOf(game, t)} deixa a cidade` : 'Quem a roda escolheu?'}</Btn><Btn kind="line" size="slim" onClick={() => play((g) => aloud(g, null))}>Ninguém sai</Btn></>}>
      <div className="stack">
        <p className="muted">No três, todos apontam ao mesmo tempo. Marque quem recebeu mais dedos.</p>
        <PeoplePicker label="Quem a roda escolheu" people={living(game)} selected={t ? [t] : []} onToggle={setT} />
      </div>
    </Stage>
  );
}

function Verdict({ game, play }: P) {
  const d = game.days.at(-1)!;
  const p = d.out ? playerOf(game, d.out) : null;
  const role = p && roleOf(game, p.id);
  const step = after(game);
  const motionOn = useSettings((s) => s.motion);
  const [shown, setShown] = useState(!p || !game.options.reveal);
  useEffect(() => {
    if (shown) return;
    if (motionOn) sfx.roll();
    const t = setTimeout(() => {
      setShown(true);
      buzz([40, 60, 90]);
      (role === 'infiltrado' ? sfx.win : sfx.lose)();
    }, motionOn ? 1300 : 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rows = Object.entries(d.counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const even = tied(game);
  const button = { fim: 'Ver o resultado', revota: 'Votar de novo', sorteio: 'Sortear quem sai', noite: 'Anoitecer' }[step];
  return (
    <Stage g={game} title={p ? 'A cidade decidiu' : 'Ninguém sai'} foot={<Btn size="big" disabled={!shown} onClick={() => play((g) => follow(g, rng))}>{shown ? button : 'E era…'}</Btn>}>
      <div className="stack lg">
        <div className="verdict">
          {p ? (
            <>
              <Face id={p.avatar} />
              <h2>{p.name}</h2>
              <div className="stamp-slot">
                {!game.options.reveal ? <p className="muted">O papel só aparece no fim.</p> : shown && (
                  <motion.p className={`stamp p-${role === 'infiltrado' ? 'vermelho' : role === 'bobo' ? 'lilas' : 'verde'}`} initial={{ scale: 2.4, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 520, damping: 24 }}>{ROLES[role!].name}</motion.p>
                )}
              </div>
              {shown && game.options.reveal && role === 'bobo' && step !== 'fim' && <p>Era tudo o que o bobo queria. Ele já venceu, e o jogo segue.</p>}
            </>
          ) : (
            <><h2>{even.length ? 'Empate' : 'Fica para amanhã'}</h2><p>{even.length ? (step === 'revota' ? `Votem só entre ${list(even.map((id) => nameOf(game, id)))}.` : step === 'sorteio' ? `Entre ${list(even.map((id) => nameOf(game, id)))}, a sorte decide.` : 'Sem maioria, todo mundo continua.') : 'A cidade preferiu não tirar ninguém.'}</p></>
          )}
        </div>
        {rows.length > 0 && (
          <ul className="tally" aria-label="Votos">
            {rows.map(([t, n]) => (
              <li key={t} className={t === d.out || even.includes(t) ? 'top' : ''}>
                {t === NOBODY ? <Icon name="fechar" className="face" /> : <Face id={playerOf(game, t).avatar} />}
                <div className="barra"><i style={{ transform: `scaleX(${n / rows[0]![1]})` }} /><span>{targetName(game, t)}</span></div>
                <span className="q num" aria-label={`${n} ${n === 1 ? 'voto' : 'votos'}`}>{n}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Stage>
  );
}

const story = (g: CidadeState, n: Night): string => {
  const [t, v] = [n.target && nameOf(g, n.target), n.victim && nameOf(g, n.victim)];
  if (!t) return 'Ninguém foi atacado.';
  if (n.shield) return v ? `Atacaram ${t}, e ${v} caiu no lugar.` : `Atacaram ${t}. ${nameOf(g, n.shield)} entrou na frente e o médico salvou.`;
  return v ? `${v} não acordou.` : `Atacaram ${t}, mas o médico salvou.`;
};

export function Recap({ game }: { game: CidadeState }) {
  return (
    <>
      <section className="section"><h2>Quem era quem</h2><Who game={game} /></section>
      <section className="section">
        <h2>O que aconteceu</h2>
        <ul>
          {game.nights.map((n) => {
            const d = game.days.find((x) => x.day === n.night);
            return <li key={n.night} className="item"><span><b>Noite {n.night}: {story(game, n)}</b>{d && <span className="s">{d.out ? `De dia, a roda tirou ${nameOf(game, d.out)}.` : 'De dia, ninguém saiu.'}</span>}</span></li>;
          })}
        </ul>
      </section>
    </>
  );
}
