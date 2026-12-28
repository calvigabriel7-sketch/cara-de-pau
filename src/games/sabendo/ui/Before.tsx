/** O que vem antes da pergunta: times, chave, de quem é a vez e quanto apostar. E o fim da vez no relâmpago. */
import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../../audio/sounds';
import type { Id } from '../../../engine/types';
import { Face } from '../../../ui/art/Face';
import { Btn, IconBtn, Sheet } from '../../../ui/components/basics';
import { Icon } from '../../../ui/components/Icon';
import { Countdown, Lives, now, Stage } from '../../../ui/game/kit';
import { playerOf } from '../../engine-kit';
import { nowFight } from '../bracket';
import { seriesOf } from '../card';
import { turnOf } from '../core';
import { begin, canSwap, catName, closeTeams, moveOn, placeBet, reshuffle, setLook, setMember, swapSeats, teamsReady } from '../engine';
import { betRange, betWin, isFinale, rate } from '../score';
import { TEAM_NAME_LIMIT, TEAM_PAPERS } from '../teams';
import type { SabendoState } from '../types';
import { calls, Helps, isTeams, LEVEL_NAMES, Mark, nameOfSide, plural, Tally, type P } from './parts';

/** Que rodada é, do jeito que a roda fala. */
const roundName = (g: SabendoState) =>
  g.mode === 'sobrevivencia' ? `Volta ${g.round}` : g.mode === 'relampago' ? `${g.turn + 1}º de ${g.order.length}` : g.extra ? 'Desempate' : isFinale(g) ? 'Rodada final' : `Rodada ${g.round} de ${g.options.rounds}`;

/** De quem é a vez, bem grande. */
export function Announce({ game, play }: P) {
  const id = turnOf(game);
  const [counting, setCounting] = useState(false);
  const rush = game.mode === 'relampago';
  const open = () => play((g) => (g.stage === 'vez' ? begin(g, now()) : g));
  if (counting) return <Stage g={game} title={nameOfSide(game, id)} fit><Countdown text="Um toque já responde" onDone={open} /></Stage>;
  const act = rush ? `${game.options.run} segundos no relógio` : isTeams(game) ? 'Juntem as cabeças' : 'Leia em voz alta e responda';
  return (
    <Stage g={game} title={roundName(game)} foot={<><Helps g={game} play={play} only={['categoria', 'vida']} /><Btn size="big" onClick={() => (rush ? setCounting(true) : open())}>{rush ? 'Valendo' : 'Abrir a pergunta'}</Btn></>}>
      <div className="quiz">
        {isFinale(game) && <p className="heads-up loud">{game.mode === 'equipes' ? 'Rodada final: tudo vale o dobro.' : 'Rodada final: dá para arriscar tudo.'}</p>}
        <motion.div className="on-turn" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }}>
          <Mark g={game} id={id} />
          <h2>{nameOfSide(game, id)}</h2>
          <p className="act">{act}</p>
          {!rush && <p className="muted">{game.up.cat ? `${catName(game, game.up.cat)}, ` : 'Pergunta '}{LEVEL_NAMES[game.up.level].toLowerCase()}</p>}
          {game.lives[id] !== undefined && <Lives left={game.lives[id]!} total={game.options.lives} />}
        </motion.div>
        {(game.turn > 0 || game.round > 1) && <Tally g={game} />}
      </div>
    </Stage>
  );
}

/** Categoria e nível à vista, a pergunta ainda não: quanto arriscar. */
export function Bet({ game, play }: P) {
  const id = turnOf(game);
  const { min, max, all } = betRange(game, id);
  const have = game.score[id]!;
  const step = Math.max(1, Math.min(game.options.minBet, 10));
  const [bet, setBet] = useState(min);
  const fit = (n: number) => Math.max(min, Math.min(max, n));
  const set = (n: number) => (sfx.toggle(n > bet), buzz(8), setBet(n));
  const quick = useMemo(() => {
    const list: [string, number][] = [['Mínimo', min], ['Um quarto', fit(Math.round(have / 4 / 5) * 5)], ['Metade', fit(Math.round(have / 2 / 5) * 5)]];
    if (all !== null) list.push(['Tudo', all]);
    else list.push(['Máximo', max]);
    return list.filter(([, n], i) => list.findIndex(([, x]) => x === n) === i || i === list.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, all, have]);
  const everything = bet === have;
  return (
    <Stage
      g={game} title={roundName(game)}
      foot={<Btn size="big" quiet className={everything ? 'risk' : ''} onClick={() => { sfx.doubt(); buzz(everything ? [50, 40, 120] : 30); play((g) => (g.stage === 'aposta' ? placeBet(g, bet, now()) : g)); }}>{everything ? 'Arriscar tudo' : `Arriscar ${bet}`}<small>Depois não dá para voltar atrás</small></Btn>}
    >
      <div className="quiz">
        {isFinale(game) && <p className="heads-up loud">Rodada final: sem limite de aposta.</p>}
        <div className="duel-line"><Mark g={game} id={id} /><div><p className="muted">Vez de</p><h2>{nameOfSide(game, id)}</h2></div><div className="stake"><p className="muted">Tem</p><b className="num">{have}</b></div></div>
        <div className="ask-card teaser"><p className="ask lg">{catName(game, game.up.cat!)}</p><p className="tags"><span>Pergunta {LEVEL_NAMES[game.up.level].toLowerCase()}</span></p></div>
        <Helps g={game} play={play} only={['categoria']} />
        <div className="bidder three">
          <button type="button" aria-label="Menos" disabled={bet <= min} onClick={() => set(fit(Math.min(bet, max + step) - step))}><Icon name="menos" /></button>
          <output className="num" aria-live="polite" aria-label="Sua aposta">{bet}</output>
          <button type="button" aria-label="Mais" disabled={bet >= max} onClick={() => set(fit(bet + step))}><Icon name="mais" /></button>
        </div>
        <div className="quick-bets" role="group" aria-label="Apostas prontas">{quick.map(([name, n]) => <button key={name} type="button" className="pick" aria-pressed={bet === n} onClick={() => set(n)}>{name}<span className="n">{n}</span></button>)}</div>
        <p className="odds"><span>Acertou <b className="num">+{betWin(game, game.up.level, bet)}</b></span><span>Errou <b className="num">-{bet}</b></span></p>
        <Tally g={game} />
      </div>
    </Stage>
  );
}

/** Quem enfrenta quem agora, e o que ainda falta na chave. */
export function Bracket({ game, play }: P) {
  const b = game.bracket!;
  const f = nowFight(b)!;
  const phase = b.phases.at(-1)!;
  const [seat, setSeat] = useState<Id | null>(null);
  const swap = canSwap(game);
  const later = phase.filter((x) => !x.winner && x !== f);
  const pick = (id: Id) => {
    sfx.lock();
    if (seat === null) return setSeat(id);
    if (seat !== id) play((g) => swapSeats(g, seat, id));
    setSeat(null);
  };
  const n = seriesOf(game.options);
  const Seat = ({ id }: { id: Id }) => <button type="button" className="seat" aria-pressed={seat === id} onClick={() => pick(id)}><Mark g={game} id={id} /><b>{nameOfSide(game, id)}</b></button>;
  const others = [...b.waiting, ...b.queue];
  return (
    <Stage g={game} title={b.names.at(-1)!} foot={<Btn size="big" quiet onClick={() => { sfx.doubt(); buzz([40, 40, 90]); play((g) => (g.stage === 'chave' ? begin(g, now()) : g)); }}>Começar o duelo</Btn>}>
      <div className="quiz">
        <div className="clash">
          <motion.div initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}><Mark g={game} id={f.a} /><b>{nameOfSide(game, f.a)}</b></motion.div>
          <motion.i initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.12, type: 'spring', stiffness: 420, damping: 14 }} aria-hidden="true"><Icon name="raio" /></motion.i>
          <motion.div initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}><Mark g={game} id={f.b} /><b>{nameOfSide(game, f.b)}</b></motion.div>
        </div>
        <p className="center muted">{n === 1 ? 'Uma pergunta para cada um.' : game.options.series === 0 ? `${n} perguntas para cada um.` : `Melhor de ${n}.`} {nameOfSide(game, game.order[game.turn]!)} começa.</p>
        {swap && (
          <section className="section">
            <h2>Quem enfrenta quem</h2>
            <p className="muted" style={{ marginBottom: 8 }}>{seat ? `Agora toque em quem troca de lugar com ${nameOfSide(game, seat)}.` : 'Toque em duas pessoas para trocá-las de lugar.'}</p>
            <ul className="seats">
              {phase.map((x) => <li key={`${x.a}-${x.b}`}><Seat id={x.a} /><i>x</i><Seat id={x.b} /></li>)}
              {others.map((id) => <li key={id} className="alone"><Seat id={id} /><small>{b.queue.length ? 'desafia depois' : 'espera a próxima fase'}</small></li>)}
            </ul>
          </section>
        )}
        {!swap && (later.length > 0 || others.length > 0) && (
          <section className="section">
            <h2>Depois</h2>
            <ul className="facts">
              {later.slice(0, 6).map((x) => <li key={`${x.a}-${x.b}`}>{nameOfSide(game, x.a)} x {nameOfSide(game, x.b)}</li>)}
              {later.length > 6 && <li>E mais {later.length - 6} duelos.</li>}
              {others.length > 0 && <li>{others.map((id) => nameOfSide(game, id)).join(', ')} {b.queue.length ? 'na fila.' : 'esperando.'}</li>}
            </ul>
          </section>
        )}
        {game.used.length > 0 && game.options.cup === 'todos' && <Tally g={game} />}
      </div>
    </Stage>
  );
}

/** Acabou o tempo da pessoa no relâmpago. */
export function RunOver({ game, play }: P) {
  const id = turnOf(game);
  const t = game.tally[id]!;
  const next = moveOn(game);
  const wrong = t.asked - t.right;
  return (
    <Stage g={game} title="Acabou o tempo" foot={<Btn size="big" onClick={() => play((g) => (g.stage === 'volta' ? moveOn(g) : g))}>{next.stage === 'resultado' ? 'Ver o resultado' : calls(next)}</Btn>}>
      <div className="quiz">
        <motion.div className="on-turn" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }}>
          <Mark g={game} id={id} />
          <h2>{nameOfSide(game, id)}</h2>
          <p className="act">{plural(game.score[id]!, 'ponto', 'pontos')}</p>
        </motion.div>
        <dl className="run-stats">
          <div><dt>Certas</dt><dd className="num">{t.right}</dd></div>
          <div><dt>Erradas</dt><dd className="num">{wrong}</dd></div>
          <div><dt>Puladas</dt><dd className="num">{t.skipped}</dd></div>
          <div><dt>Acerto</dt><dd className="num">{rate(t)}%</dd></div>
        </dl>
        {game.turn > 0 && <Tally g={game} />}
      </div>
    </Stage>
  );
}

/** Montar os times: nome, cor e quem é de cada um. */
export function Teams({ game, play }: P) {
  const [editing, setEditing] = useState<Id | null>(null);
  const [moving, setMoving] = useState<Id | null>(null);
  const ready = teamsReady(game);
  const team = game.sides.find((s) => s.id === editing);
  const move = (id: Id) => {
    sfx.lock();
    // Com dois times só há um destino.
    if (game.sides.length === 2) return play((g) => setMember(g, id, g.sides.find((s) => !s.members.includes(id))!.id));
    setMoving(id);
  };
  return (
    <Stage g={game} title="Times" foot={<><Btn size="big" disabled={!ready} onClick={() => play(closeTeams)}>{ready ? 'Times prontos' : 'Todo time precisa de alguém'}</Btn></>}>
      <div className="stack">
        <p className="muted">Toque em uma pessoa para mudar de time, e no nome do time para trocar nome e cor.</p>
        <ul className="teams">
          {game.sides.map((s) => (
            <li key={s.id} className={`p-${s.paper}`}>
              <button type="button" className="team-name" aria-label={`Mudar nome e cor: ${s.name}`} onClick={() => (sfx.tap(), setEditing(s.id))}><b>{s.name}</b><Icon name="caneta" /></button>
              <div className="members">
                {s.members.map((id) => { const p = playerOf(game, id); return <button key={id} type="button" aria-label={`Mudar ${p.name} de time`} onClick={() => move(id)}><Face id={p.avatar} /><span>{p.name}</span></button>; })}
                {!s.members.length && <p>Ninguém ainda.</p>}
              </div>
            </li>
          ))}
        </ul>
        <Btn kind="line" size="slim" quiet onClick={() => (sfx.spin(), play(reshuffle))}>Sortear de novo</Btn>
      </div>
      {team && <TeamEditor game={game} play={play} id={team.id} onClose={() => setEditing(null)} />}
      {moving && (
        <Sheet title={`${playerOf(game, moving).name} vai para`} onClose={() => setMoving(null)}>
          {game.sides.filter((s) => !s.members.includes(moving)).map((s) => <Btn key={s.id} paper={s.paper!} onClick={() => (play((g) => setMember(g, moving, s.id)), setMoving(null))}>{s.name}</Btn>)}
        </Sheet>
      )}
    </Stage>
  );
}

function TeamEditor({ game, play, id, onClose }: P & { id: Id; onClose: () => void }) {
  const team = game.sides.find((s) => s.id === id)!;
  const [name, setName] = useState(team.name);
  const taken = game.sides.some((s) => s.id !== id && s.name.toLowerCase() === name.trim().toLowerCase());
  return (
    <Sheet title="Time" onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (taken) return; play((g) => setLook(g, id, { name })); onClose(); }}>
        <input className="field" value={name} maxLength={TEAM_NAME_LIMIT} aria-label="Nome do time" autoComplete="off" onChange={(e) => setName(e.target.value)} />
        {taken && <p className="warn">Já há um time com esse nome.</p>}
        <div className="colors" role="radiogroup" aria-label="Cor do time">
          {TEAM_PAPERS.map((p) => <IconBtn key={p} icon="certo" label={p} role="radio" aria-checked={team.paper === p} className={`p-${p}`} onClick={() => play((g) => setLook(g, id, { paper: p }))} />)}
        </div>
        <Btn type="submit" disabled={taken || !name.trim()}>Pronto</Btn>
      </form>
    </Sheet>
  );
}
