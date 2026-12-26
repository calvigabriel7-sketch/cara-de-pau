import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { judgeGuess, nextStep, proceed, triesLeft, writeGuess } from '../../engine/match';
import { BASE_MODES } from '../../engine/modes';
import { alive, isHostile, roleName, seatOf } from '../../engine/outcome';
import type { ContentKind, Match } from '../../engine/types';
import { supply } from '../../store/match';
import { useSettings } from '../../store/settings';
import { Face } from '../art/Face';
import { Btn } from '../components/basics';
import { Icon } from '../components/Icon';
import { now, play, rng, Stage } from './shared';
import { targetName } from './Voting';

/** Quanto dura o suspense antes de carimbar o papel. */
const SUSPENSE = 1300;

const list = (names: string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`);

export function Count({ m }: { m: Match }) {
  const last = m.log.at(-1)!;
  const tally = last.tally!;
  const step = nextStep(m);
  const scenario = BASE_MODES[m.base].ballot === 'cenario';
  const motionOn = useSettings((s) => s.motion);
  const outs = last.outs.map((id) => seatOf(m, id));
  const caught = outs.length > 0 && outs.every((s) => isHostile(s.role));
  // Mesmo com papéis ocultos, quem ganhou direito ao palpite precisa ser conhecido.
  const showRole = outs.length > 0 && (m.options.revealRoles || step !== 'rodada');
  const [shown, setShown] = useState(!showRole);

  useEffect(() => {
    if (shown) return;
    if (motionOn) sfx.roll();
    const t = setTimeout(() => {
      setShown(true);
      buzz([40, 60, 90]);
      (caught ? sfx.win : sfx.lose)();
    }, motionOn ? SUSPENSE : 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = Object.entries(tally.counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] ?? 1;
  const names = (ids: string[]) => list(ids.map((t) => targetName(m, t)));
  const button = { revotar: 'Votar de novo', discutir: 'Discutir mais', seguir: 'Seguir a partida', palpite: 'Última chance', fim: 'Ver o resultado', rodada: 'Próxima rodada' }[step];
  const waiting = tally.decided.length && !outs.length && !scenario ? `${names(tally.decided)} já ${tally.decided.length > 1 ? 'saem' : 'sai'}. ` : '';
  const tieText = {
    revotar: tally.tied.length > 1 ? `${waiting}Nova votação só entre ${names(tally.tied)}.` : 'Votem de novo.',
    discutir: 'Mais um tempo de conversa, e outra votação.',
    fim: outs.length ? 'Empatou na última vaga, e mais ninguém sai.' : 'Ninguém foi acusado.',
    rodada: 'Ninguém sai. Mais uma rodada.',
    seguir: '', palpite: '',
  }[step];
  const renews = BASE_MODES[m.base].renew !== undefined;

  return (
    <Stage
      m={m} title={tally.tie && !outs.length ? 'Sem decisão' : 'A roda falou'}
      foot={<Btn disabled={!shown} onClick={() => play((x) => proceed(x, rng, now(), step === 'rodada' && renews ? supply() : undefined))}>{shown ? button : outs.length > 1 ? 'E os papéis são…' : 'E o papel é…'}</Btn>}
    >
      <div className="stack lg">
        {outs.length > 0 && (
          <ul className={`verdicts ${outs.length > 1 ? 'many' : ''} ${outs.length === 3 || outs.length > 4 ? 'three' : ''}`} aria-label="Quem saiu">
            {outs.map((s, i) => {
              const hostile = isHostile(s.role);
              return (
                <li key={s.player.id} className="verdict">
                  <Face id={s.player.avatar} />
                  <h2>{s.player.name}</h2>
                  {(showRole || i === 0) && (
                    <div className="stamp-slot">
                      {showRole ? shown && (
                        <motion.p className={`stamp p-${hostile ? 'vermelho' : 'verde'}`} initial={{ scale: 2.4, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 520, damping: 24, delay: motionOn ? i * 0.22 : 0 }}>
                          {hostile ? roleName(s.role, m) : 'Inocente'}
                        </motion.p>
                      ) : <p className="muted">O papel só aparece no fim.</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {scenario && !tally.tie && (
          <div className="verdict"><p className="muted">A roda decidiu</p><h2 className={tally.decided.length > 2 ? 'long' : ''}>{names(tally.decided)}</h2></div>
        )}
        {tally.tie && (
          <div className="verdict">
            <h2>{rows.length ? 'Empate' : 'Sem acordo'}</h2>
            <p>{tieText}</p>
          </div>
        )}
        {rows.length > 0 && (
          <ul className="tally" aria-label="Votos">
            {rows.map(([t, n]) => (
              <li key={t} className={tally.tied.includes(t) || tally.decided.includes(t) ? 'top' : ''}>
                {t.startsWith('#') ? <Icon name="acusar" className="face" /> : <Face id={seatOf(m, t).player.avatar} />}
                <div className="barra"><i style={{ transform: `scaleX(${n / max})` }} /><span>{targetName(m, t)}</span></div>
                <span className="q num" aria-label={`${n} ${n === 1 ? 'voto' : 'votos'}`}>{n}</span>
              </li>
            ))}
          </ul>
        )}
        {step === 'seguir' && shown && <p className="center">Ainda tem impostor na roda. Conversem e votem.</p>}
        {step === 'rodada' && shown && <p className="center">{m.options.revealRoles && outs.length > 0 ? (caught ? 'Ainda tem mais gente escondida. ' : 'O impostor continua na roda. ') : ''}Restam {alive(m).length} pessoas.{renews && ' A próxima rodada tem pergunta nova.'}</p>}
      </div>
    </Stage>
  );
}

const ASK: Record<ContentKind, [question: string, reveal: string]> = {
  palavras: ['Qual era a palavra do grupo?', 'Mostrar a palavra'],
  locais: ['Que lugar era esse?', 'Mostrar o lugar'],
  mimicas: ['O que o grupo estava imitando?', 'Mostrar a ação'],
  desenhos: ['Qual era o tema do desenho?', 'Mostrar o tema'],
  perguntas: ['Qual era a pergunta do grupo?', 'Mostrar a pergunta'],
  historias: ['Qual era a história do grupo?', 'Mostrar a história'],
  temas: ['Qual era o tema?', 'Mostrar o tema'],
};

/** Última chance de quem foi pego. A resposta só aparece depois do palpite. */
export function Chance({ m }: { m: Match }) {
  const [text, setText] = useState(m.guess?.text ?? '');
  const [shown, setShown] = useState(false);
  const p = seatOf(m, m.guess!.by).player;
  // Quando a roda pega vários, um fala por todos.
  const partners = m.seats.filter((s) => isHostile(s.role) && !s.alive && s.player.id !== p.id).map((s) => s.player.name);
  const [question, reveal] = ASK[m.content.kind];
  const left = triesLeft(m);
  const missed = m.guess!.missed ?? [];

  // Com outra tentativa pela frente, a resposta não pode aparecer: quem sabe a palavra diz se foi.
  if (shown && left > 1)
    return (
      <Stage
        m={m} title="Acertou?"
        foot={<div className="row"><Btn paper="vermelho" onClick={() => { play((x) => judgeGuess(x, false)); setText(''); setShown(false); }}>Errou</Btn><Btn paper="verde" onClick={() => play((x) => judgeGuess(x, true))}>Acertou</Btn></div>}
      >
        <div className="stack lg">
          {m.guess!.text && <div className="truth"><p className="muted">{p.name} disse</p><p className={`t ${m.guess!.text.length > 28 ? 'long' : ''}`}>{m.guess!.text}</p></div>}
          <p className="big-q">Quem sabe a resposta diz se foi. Sem contar qual é.</p>
          <p className="muted">Se errou, ainda {left === 2 ? 'tem mais uma tentativa' : `tem mais ${left - 1} tentativas`}.</p>
        </div>
      </Stage>
    );

  if (shown)
    return (
      <Stage m={m} title="Acertou?" foot={<div className="row"><Btn paper="vermelho" onClick={() => play((x) => judgeGuess(x, false))}>Errou</Btn><Btn paper="verde" onClick={() => play((x) => judgeGuess(x, true))}>Acertou</Btn></div>}>
        <div className="stack lg">
          {m.guess!.text && <div className="truth"><p className="muted">{p.name} disse</p><p className={`t ${m.guess!.text.length > 28 ? 'long' : ''}`}>{m.guess!.text}</p></div>}
          <div className="truth"><p className="muted">{m.content.label}</p><p className={`t ${m.content.truth.length > 28 ? 'long' : ''}`}>{m.content.truth}</p></div>
          <p className="muted">A roda decide se vale.</p>
        </div>
      </Stage>
    );

  return (
    <Stage
      m={m} title="Última chance"
      foot={<Btn onClick={() => { play((x) => writeGuess(x, text)); sfx.roll(); setShown(true); }}>{text.trim() ? 'Confirmar palpite' : left > 1 ? 'Já disse em voz alta' : `Já disse. ${reveal}`}</Btn>}
    >
      <div className="stack">
        <div className="starter"><Face id={p.avatar} /><div><h2>{p.name}</h2><p>{partners.length ? `dá o palpite ${partners.length > 1 ? 'por todos' : 'pelos dois'}, e ainda dá para virar` : 'foi pego, mas ainda pode virar'}</p></div></div>
        <p className="big-q">{question}</p>
        {partners.length > 0 && <p className="muted">Combine baixinho com {list(partners)}. {left > 1 ? '' : 'Vale um palpite só.'}</p>}
        {(m.options.guessTries > 1) && <p className="muted">{left === 1 ? 'Última tentativa.' : `${left} tentativas.`}{missed.some(Boolean) && ` Já errou: ${missed.filter(Boolean).join(', ')}.`}</p>}
        <input className="field" value={text} maxLength={80} autoComplete="off" enterKeyHint="done" placeholder="Escreva ou fale em voz alta" aria-label="Palpite" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </div>
    </Stage>
  );
}
