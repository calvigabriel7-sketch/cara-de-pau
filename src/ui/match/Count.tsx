import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { judgeGuess, nextStep, proceed, writeGuess } from '../../engine/match';
import { BASE_MODES } from '../../engine/modes';
import { alive, isHostile, roleName, seatOf } from '../../engine/outcome';
import type { ContentKind, Match } from '../../engine/types';
import { useSettings } from '../../store/settings';
import { Face } from '../art/Face';
import { Btn } from '../components/basics';
import { Icon } from '../components/Icon';
import { now, play, rng, Stage } from './shared';
import { targetName } from './Voting';

/** Quanto dura o suspense antes de carimbar o papel. */
const SUSPENSE = 1300;

export function Count({ m }: { m: Match }) {
  const last = m.log.at(-1)!;
  const tally = last.tally!;
  const step = nextStep(m);
  const scenario = BASE_MODES[m.base].ballot === 'cenario';
  const motionOn = useSettings((s) => s.motion);
  const out = last.out ? seatOf(m, last.out) : null;
  const hostile = last.outRole !== null && isHostile(last.outRole);
  // Mesmo com papéis ocultos, quem ganhou direito ao palpite precisa ser conhecido.
  const showRole = out !== null && (m.options.revealRoles || step !== 'rodada');
  const [shown, setShown] = useState(!showRole);

  useEffect(() => {
    if (shown) return;
    if (motionOn) sfx.roll();
    const t = setTimeout(() => {
      setShown(true);
      buzz([40, 60, 90]);
      (hostile ? sfx.win : sfx.lose)();
    }, motionOn ? SUSPENSE : 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = Object.entries(tally.counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] ?? 1;
  const button = { revotar: 'Votar de novo', discutir: 'Discutir mais', palpite: 'Última chance', fim: 'Ver o resultado', rodada: 'Próxima rodada' }[step];

  return (
    <Stage m={m} title={tally.tie ? 'Sem decisão' : 'A roda falou'} foot={<Btn disabled={!shown} onClick={() => play((x) => proceed(x, rng, now()))}>{button}</Btn>}>
      <div className="stack lg">
        {out && (
          <div className="verdict">
            <Face id={out.player.avatar} />
            <h2>{out.player.name}</h2>
            <div className="stamp-slot">
              {showRole ? shown && (
                <motion.p className={`stamp p-${hostile ? 'vermelho' : 'verde'}`} initial={{ scale: 2.4, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 520, damping: 24 }}>
                  {hostile ? roleName(last.outRole!, m) : 'Inocente'}
                </motion.p>
              ) : <p className="muted">O papel só aparece no fim.</p>}
            </div>
          </div>
        )}
        {scenario && !tally.tie && (
          <div className="verdict"><p className="muted">A roda decidiu</p><h2>{tally.decided.map((t) => targetName(m, t)).join(', ')}</h2></div>
        )}
        {tally.tie && (
          <div className="verdict">
            <h2>{rows.length ? 'Empate' : 'Sem acordo'}</h2>
            <p>{{ revotar: tally.top.length >= 2 ? `Nova votação só entre ${tally.top.map((t) => targetName(m, t)).join(' e ')}.` : 'Votem de novo.', discutir: 'Mais um tempo de conversa, e outra votação.', fim: 'Ninguém foi acusado.', rodada: 'Ninguém sai. Mais uma rodada.', palpite: '' }[step]}</p>
          </div>
        )}
        {rows.length > 0 && (
          <ul className="tally" aria-label="Votos">
            {rows.map(([t, n]) => (
              <li key={t} className={tally.top.includes(t) || tally.decided.includes(t) ? 'top' : ''}>
                {t.startsWith('#') ? <Icon name="acusar" className="face" /> : <Face id={seatOf(m, t).player.avatar} />}
                <div className="barra"><i style={{ transform: `scaleX(${n / max})` }} /><span>{targetName(m, t)}</span></div>
                <span className="q num" aria-label={`${n} ${n === 1 ? 'voto' : 'votos'}`}>{n}</span>
              </li>
            ))}
          </ul>
        )}
        {step === 'rodada' && shown && <p className="center">{m.options.revealRoles && out ? (hostile ? 'Ainda tem mais gente escondida. ' : 'O impostor continua na roda. ') : ''}Restam {alive(m).length} pessoas.</p>}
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
  const [question, reveal] = ASK[m.content.kind];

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
      foot={<Btn onClick={() => { play((x) => writeGuess(x, text)); sfx.roll(); setShown(true); }}>{text.trim() ? 'Confirmar palpite' : `Já disse. ${reveal}`}</Btn>}
    >
      <div className="stack">
        <div className="starter"><Face id={p.avatar} /><div><h2>{p.name}</h2><p>foi pego, mas ainda pode virar</p></div></div>
        <p className="big-q">{question}</p>
        <input className="field" value={text} maxLength={80} autoComplete="off" enterKeyHint="done" placeholder="Escreva ou fale em voz alta" aria-label="Palpite" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </div>
    </Stage>
  );
}
