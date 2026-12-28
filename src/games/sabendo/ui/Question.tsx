/** A pergunta valendo e o que aconteceu com ela. */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../../audio/sounds';
import { useSettings } from '../../../store/settings';
import { Btn } from '../../../ui/components/basics';
import { Flags } from '../../../ui/components/Flags';
import { Icon } from '../../../ui/components/Icon';
import { Lives, now, Stage } from '../../../ui/game/kit';
import { nameOf } from '../../engine-kit';
import { inGame, sideOf } from '../core';
import { answer, catName, giveUp, moveOn, stopTalk, timeUp } from '../engine';
import { canHelp, HELPS_FOR } from '../helps';
import { fightScore } from '../modes/duelo';
import { canPass, pass, passTarget } from '../modes/passa';
import { skip } from '../modes/relampago';
import { gain, isFinale } from '../score';
import { spokesman } from '../teams';
import type { Asked, SabendoState } from '../types';
import { advance, calls, Helps, isTeams, LEVEL_NAMES, Mark, nameOfSide, plural, QuizClock, seconds, shownFight, straight, suddenDeath, Tally, Versus, type P } from './parts';

const LETTERS = ['A', 'B', 'C', 'D'];
/** Tamanho da letra pelo tamanho da pergunta: a de uma linha enche o cartaz, a comprida cabe. */
const sizeOf = (text: string) => (text.length <= 42 ? 'xl' : text.length <= 76 ? 'lg' : text.length <= 106 ? 'md' : 'sm');
/** A jogada vale para esta pergunta e esta pessoa; se já mudou, não faz nada. */
const here = (q: Asked, move: (g: SabendoState) => SabendoState) => (g: SabendoState) => (g.stage === 'pergunta' && g.q?.id === q.id && g.q.by === q.by ? move(g) : g);

function Card({ g, q, children }: { g: SabendoState; q: Asked; children?: React.ReactNode }) {
  return (
    <div className="ask-card">
      <p className="tags"><b>{catName(g, q.cat)}</b><span>{LEVEL_NAMES[q.level]}</span>{children}</p>
      <p className={`ask ${sizeOf(q.text)}`}>{q.text}</p>
    </div>
  );
}

function Answers({ q, picked, instant, onPick }: { q: Asked; picked: number | null; instant: boolean; onPick: (i: number) => void }) {
  return (
    <div className="options" role={instant ? 'group' : 'radiogroup'} aria-label="Respostas">
      {q.options.map((text, i) => {
        const gone = q.gone.includes(i);
        return (
          <button key={i} type="button" style={{ '--i': i } as CSSProperties} className={gone ? 'gone' : ''} disabled={gone} {...(!instant && { role: 'radio', 'aria-checked': picked === i })} onClick={() => onPick(i)}>
            <i aria-hidden="true">{LETTERS[i]}</i><span>{text}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Avisos curtos acima da pergunta: por que ela está com esta pessoa e o que está em jogo. */
function notesOf(g: SabendoState, q: Asked): string[] {
  const by = nameOfSide(g, q.by);
  const out: string[] = [];
  if (q.steal) out.push(`${nameOfSide(g, q.from)} errou. ${by} tenta por metade dos pontos, sem perder nada.`);
  if (q.rescue) out.push(`Zerou. Acertando esta, volta com ${g.options.minBet * 2} pontos.`);
  if (g.passes > 0) out.push(canPass(g) ? `${nameOfSide(g, q.from)} não quis. Ainda dá para passar.` : 'Não dá mais para passar.');
  if (suddenDeath(g)) out.push('Pergunta extra: quem errar sozinho perde o duelo.');
  else if (g.extra && g.mode !== 'sobrevivencia') out.push('Desempate: só quem está na frente joga.');
  if (q.friend) out.push(`${nameOf(g, q.friend)} pode soprar.`);
  return out;
}

export function Asking(p: P) {
  return p.game.mode === 'relampago' ? <Rush {...p} /> : <Ask {...p} />;
}

function Ask({ game, play }: P) {
  const q = game.q!;
  const [mark, setMark] = useState<number | null>(null);
  const instant = !game.options.confirm;
  const picked = mark !== null && !q.gone.includes(mark) ? mark : null;
  useEffect(() => {
    if (q.steal) { sfx.wrong(); buzz(120); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Quem responde antes de acabar a conversa encerra a conversa.
  const send = (i: number) => play(here(q, (g) => answer(stopTalk(g, now()), i, now())));
  const tap = (i: number) => {
    if (instant) return send(i);
    sfx.lock();
    buzz(10);
    setMark(picked === i ? null : i);
  };
  const worth = game.mode === 'tudo' ? (q.rescue ? null : `Apostou ${game.bet}`) : ['classico', 'passa', 'equipes'].includes(game.mode) ? `${isFinale(game) ? 'Final: vale' : 'Vale'} ${gain({ ...game, clock: null }, q, 0)}` : null;
  const helping = HELPS_FOR[game.mode].some((h) => canHelp(game, h));
  const last = game.mode === 'passa' && !canPass(game);

  return (
    <Stage
      g={game} title={<span className="asked-by"><Mark g={game} id={q.by} /><span>{nameOfSide(game, q.by)}{isTeams(game) && <small>{nameOf(game, spokesman(sideOf(game, q.by), game.round))} responde</small>}</span></span>}
      foot={
        <div className={`quiz-foot ${helping && game.mode === 'passa' ? 'tall' : ''}`}>
          {picked !== null && !instant ? <Btn size="big" quiet onClick={() => send(picked)}>Confirmar {LETTERS[picked]}</Btn> : (
            <>
              <Helps g={game} play={play} />
              {game.mode === 'passa' && (last
                ? <Btn kind="line" onClick={() => play(here(q, (g) => giveUp(g, now())))}>Ninguém sabe</Btn>
                : <Btn kind="line" quiet onClick={() => (sfx.next(), play(here(q, (g) => pass(g, now()))))}>Passar para {nameOfSide(game, passTarget(game))}{game.options.passCost > 0 && <small>Custa {plural(game.options.passCost, 'ponto', 'pontos')}</small>}</Btn>)}
              {!helping && game.mode !== 'passa' && <p className="muted center">{instant ? 'Um toque já vale como resposta.' : 'Leia em voz alta e escolha uma.'}</p>}
            </>
          )}
        </div>
      }
    >
      <div className="quiz">
        {game.mode === 'duelo' && <Versus g={game} />}
        {isTeams(game) && <Tally g={game} />}
        {game.clock && <QuizClock key={String(game.talking)} clock={game.clock} label={game.talking ? 'Conversem' : isTeams(game) && !q.steal ? 'Respondam' : undefined} onEnd={() => play(here(q, (g) => timeUp(g, now())))} />}
        {notesOf(game, q).map((t) => <p key={t} className="heads-up">{t}</p>)}
        <Card g={game} q={q}>{worth && <span className="worth">{worth}{q.double && ' (dobro)'}</span>}</Card>
        <Answers q={q} picked={picked} instant={instant} onPick={tap} />
      </div>
    </Stage>
  );
}

/** Relâmpago: um toque responde, a próxima entra na hora e o relógio não para. */
function Rush({ game, play }: P) {
  const q = game.q!;
  const [last, setLast] = useState<{ ok: boolean; text: string; n: number } | null>(null);
  const lock = useRef(0);
  // A pergunta seguinte aparece debaixo do mesmo dedo: um toque duplo não pode responder por ela.
  const free = () => { const t = Date.now(); if (t - lock.current < 260) return false; lock.current = t; return true; };
  const tap = (i: number) => {
    if (!free()) return;
    const ok = i === q.right;
    (ok ? sfx.right : sfx.wrong)();
    buzz(ok ? 20 : [40, 30, 40]);
    setLast({ ok, text: ok ? 'Certo' : `Era ${q.options[q.right]!}`, n: (last?.n ?? 0) + 1 });
    play(here(q, (g) => answer(g, i, now())));
  };
  const jump = () => { if (!free()) return; sfx.next(); setLast(null); play(here(q, (g) => skip(g, now()))); };
  const t = game.tally[q.by]!;
  const helping = HELPS_FOR.relampago.some((h) => canHelp(game, h));
  return (
    <Stage
      g={game} title={<span className="asked-by"><Mark g={game} id={q.by} />{nameOfSide(game, q.by)}</span>}
      foot={(game.options.skip || helping) && (
        <div className="quiz-foot low">
          {helping ? <Helps g={game} play={play} skip={game.options.skip ? jump : undefined} /> : <Btn kind="line" quiet onClick={jump}>Pular</Btn>}
        </div>
      )}
    >
      <div className="quiz rush">
        <QuizClock clock={game.clock!} onEnd={() => play((g) => (g.turn === game.turn && g.stage === 'pergunta' ? timeUp(g, now()) : g))} />
        <p className={`flash ${last ? (last.ok ? 'yes' : 'no') : ''}`} key={last?.n ?? 0} aria-live="polite">{last && <Icon name={last.ok ? 'certo' : 'fechar'} />}<span>{last ? last.text : 'Um toque já responde'}</span><b className="num">{t.right} de {t.asked}</b></p>
        <div key={`${q.id}-${t.asked + t.skipped}`} className="quiz-fill"><Card g={game} q={q} /><Answers q={q} picked={null} instant onPick={tap} /></div>
      </div>
    </Stage>
  );
}

const HEAD = { certo: 'Acertou', errado: 'Errou', tempo: 'Acabou o tempo', ninguem: 'Ninguém sabia' } as const;

function nextLabel(next: SabendoState): string {
  if (next.stage === 'resultado') return 'Ver o resultado';
  if (next.stage === 'chave') return 'Próximo duelo';
  return calls(next);
}

/** Como foi: a resposta certa, o que mudou no placar e quem vem agora. */
export function Answered({ game, play }: P) {
  const q = game.q!;
  const o = game.options;
  const next = useMemo(() => moveOn(game), [game]);
  const motionOn = useSettings((s) => s.motion);
  const [ready, setReady] = useState(false);
  const ok = q.result === 'certo';
  const out = game.outAt[q.by] !== undefined;
  const before = game.score[q.by]! - q.gain;
  // No Tudo ou Nada, metade do que a pessoa tinha já é jogada grande.
  const big = game.mode === 'tudo' && !q.rescue && game.bet * 2 >= before;
  const all = big && game.bet === before;
  const f = game.mode === 'duelo' ? shownFight(game) : null;
  const back = game.mode === 'sobrevivencia' && inGame(next).length > inGame(game).length;

  useEffect(() => {
    if (out) sfx.lose();
    else if (ok) (big ? sfx.jackpot : sfx.right)();
    else if (q.result !== 'tempo') sfx.wrong();
    buzz(ok ? (big ? [40, 30, 40, 30, 120] : 30) : out ? [200, 80, 200] : [90, 50, 90]);
    // Um segundo toque no "Confirmar" não pode pular a resposta.
    const t = setTimeout(() => setReady(true), 420);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = q.options.map((text, i) => ({ text, i })).filter(({ i }) => (i === q.right && (o.reveal || ok)) || i === q.picked);
  const left = game.lives[q.by];
  return (
    <>
      <Stage
        g={game} title={<span className="asked-by"><Mark g={game} id={q.by} />{nameOfSide(game, q.by)}</span>}
        foot={<Btn size="big" disabled={!ready} onClick={() => play((g) => (g.stage === 'resposta' ? advance(g) : g))}>{nextLabel(next)}{straight(next) && <small>A pergunta abre na hora</small>}</Btn>}
      >
        <div className="quiz done">
          {f && <Versus g={game} />}
          <motion.div
            className={`result ${ok ? 'yes' : 'no'} ${big ? 'big' : ''}`} role="status"
            initial={{ scale: big ? 1.5 : 1.25, opacity: 0 }} animate={{ scale: 1, opacity: 1, ...(ok ? {} : { x: [0, -9, 9, -6, 6, 0] }) }} transition={{ type: 'spring', stiffness: 460, damping: 22, x: { type: 'tween', duration: 0.38 } }}
          >
            <h2>{q.rescue && ok ? 'Voltou ao jogo' : all ? (ok ? 'Tudo em dobro' : 'Perdeu tudo') : HEAD[q.result!]}</h2>
            {q.gain !== 0 && <strong className="num">{q.gain > 0 ? '+' : ''}{q.gain}</strong>}
            {left !== undefined && <Lives left={left} total={o.lives} />}
          </motion.div>
          {out && <p className="heads-up loud">{game.mode === 'tudo' ? 'Zerou e saiu do jogo.' : `${nameOfSide(game, q.by)} está fora.`}</p>}
          {q.healed && <p className="heads-up">Três seguidas: ganhou uma vida de volta.</p>}
          {back && <p className="heads-up loud">Os últimos caíram juntos. Voltam com uma vida cada para decidir.</p>}
          {f?.winner && <p className="heads-up loud">{nameOfSide(game, f.winner)} vence o duelo por {Math.max(...fightScore(f))} a {Math.min(...fightScore(f))}.</p>}
          <Card g={game} q={q} />
          <ul className="options shown" aria-label="Respostas">
            {shown.map(({ text, i }) => <li key={i} className={i === q.right ? 'yes' : 'no'}><i aria-hidden="true">{LETTERS[i]}</i><span>{text}</span><Icon name={i === q.right ? 'certo' : 'fechar'} /><span className="sr">{i === q.right ? 'certa' : 'errada'}</span></li>)}
          </ul>
          {o.reveal && o.explain && q.why && <p className="why">{q.why}</p>}
          {ok && <p className="muted center">Respondeu em {seconds(q.ms)}.</p>}
          {!f && <Tally g={game} />}
        </div>
      </Stage>
      {ok && big && motionOn && <Flags />}
    </>
  );
}
