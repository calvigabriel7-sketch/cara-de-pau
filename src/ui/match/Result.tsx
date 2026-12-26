import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { APP } from '../../config/app';
import { BASE_MODES, MODES, type Paper } from '../../engine/modes';
import { factionResults } from '../../engine/modes/faccoes';
import { isHostile, roleName } from '../../engine/outcome';
import type { Match, Seat, Winner } from '../../engine/types';
import { startProblem, useMatch } from '../../store/match';
import { useNav } from '../../store/nav';
import { useRecords } from '../../store/records';
import { useRoster } from '../../store/roster';
import { useSettings } from '../../store/settings';
import { Face } from '../art/Face';
import { Liar } from '../art/Liar';
import { Btn, IconBtn, Screen } from '../components/basics';
import { toast } from '../components/toast';
import { UpdateNotice } from '../screens/Home';
import { AnswerList } from './Answers';
import { saveDrawing } from './Board';
import { DrawingReview } from './Discussion';

const LOOK: Record<Winner, Paper> = { grupo: 'verde', impostores: 'vermelho', individual: 'amarelo', ninguem: 'lilas' };
const FLAGS: Paper[] = ['amarelo', 'rosa', 'verde', 'azul', 'laranja', 'lilas'];

function Flags() {
  // Valores fixos por posição: a festa é a mesma a cada desenho, sem saltos.
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    return { paper: FLAGS[i % FLAGS.length]!, style: { left: `${r(1) * 100}%`, '--d': `${2 + r(2) * 1.6}s`, '--w': `${r(3) * 0.9}s`, '--x': `${(r(4) - 0.5) * 160}px`, '--r': `${(r(5) - 0.5) * 900}deg` } as CSSProperties };
  }), []);
  return <div className="confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} className={`p-${b.paper}`} style={b.style} />)}</div>;
}

export function Result({ m }: { m: Match }) {
  const { reset, home } = useNav();
  const motionOn = useSettings((s) => s.motion);
  const players = useRoster((s) => s.players.length);
  const session = useRecords((s) => s.session);
  const [saving, setSaving] = useState(false);
  const o = m.outcome!;
  const fell = o.winner === 'grupo';
  const party = o.winner === 'grupo' || o.winner === 'individual';
  // Toda palavra tem uma parecida na base; só interessa se alguém a recebeu.
  const altUsed = m.base !== 'faccoes' && m.content.alt !== '' && m.seats.some((s) => s.item === m.content.alt);
  const [nose, setNose] = useState(motionOn ? 0.1 : 1);

  useEffect(() => {
    if (party) sfx.win();
    else sfx.lose();
    buzz(party ? [60, 50, 60, 50, 140] : [220]);
    const t = setTimeout(() => setNose(o.winner === 'impostores' ? 1 : 0.55), 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const again = () => {
    const mode = m.viaRoulette ? 'roleta' : m.modeId;
    const problem = startProblem(mode, players);
    if (problem) return toast(problem);
    useMatch.getState().again();
  };
  const save = async () => {
    setSaving(true);
    await saveDrawing(m.strokes, m.content.truth, `${APP.name}, ${m.seats.length} pessoas`).catch((e: Error) => toast(e.message));
    setSaving(false);
  };

  return (
    <>
      <Screen
        title={MODES[m.modeId].name} onBack={null}
        side={<IconBtn icon="trofeu" label="Placar" onClick={() => useNav.getState().go({ name: 'placar' })} />}
        foot={
          <>
            <Btn size="big" quiet onClick={() => (sfx.start(), again())}>Jogar novamente</Btn>
            <div className="row">
              <Btn kind="line" size="slim" onClick={() => reset({ name: 'modos' })}>Trocar de jogo</Btn>
              <Btn kind="line" size="slim" onClick={home}>Início</Btn>
            </div>
          </>
        }
      >
        <div className="stack lg">
          <motion.section className={`final p-${LOOK[o.winner]}`} initial={fell ? { y: -40, opacity: 0 } : { scale: 0.9, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
            <Liar nose={nose} broken={fell} />
            <h2>{o.title}</h2>
            <p>{o.reason}</p>
          </motion.section>

          <section className="truth">
            <p className="muted">{m.past?.length ? 'A última pergunta era' : m.content.label}</p>
            <p className={`t ${m.content.truth.length > 28 ? 'long' : ''}`}>{m.base === 'faccoes' ? `${m.content.truth} e ${m.content.alt}` : m.content.truth}</p>
            {altUsed && <><p className="muted" style={{ marginTop: 10 }}>{{ perguntas: 'A outra pergunta era', temas: 'A pista da maioria era', historias: 'A outra premissa era', mimicas: 'A outra ação era' }[m.content.kind as string] ?? 'A palavra diferente era'}</p><p className={`t ${m.content.alt.length > 28 ? 'long' : ''}`} style={{ fontSize: m.content.alt.length > 28 ? undefined : '1.8rem' }}>{m.content.alt}</p></>}
          </section>

          {o.highlights.length > 0 && <ul className="facts">{o.highlights.map((h) => <li key={h}>{h}</li>)}</ul>}

          <People m={m} />

          {m.base === 'pergunta' && <section className="section"><h2>{m.past?.length ? `Rodada ${m.round}` : 'Respostas'}</h2><AnswerList m={m} /></section>}
          {[...(m.past ?? [])].reverse().map((r) => (
            <section key={r.number} className="section">
              <h2>Rodada {r.number}</h2>
              <p><b>{r.truth}</b></p>
              <p className="muted" style={{ margin: '4px 0 12px' }}>A outra era: {r.alt}</p>
              <AnswerList m={m} answers={r.answers} />
            </section>
          ))}
          {m.base === 'desenho' && m.strokes.length > 0 && (
            <section className="section">
              <h2>A obra</h2>
              <DrawingReview m={m} />
              <Btn kind="line" size="slim" icon="baixar" disabled={saving} style={{ marginTop: 12 }} onClick={() => void save()}>Salvar imagem</Btn>
            </section>
          )}
          {session && m.options.scoring && <p className="muted">{session.matches} {session.matches === 1 ? 'partida jogada' : 'partidas jogadas'} nesta sessão. O placar está no troféu.</p>}
          <UpdateNotice />
        </div>
      </Screen>
      {party && motionOn && <Flags />}
    </>
  );
}

function People({ m }: { m: Match }) {
  const o = m.outcome!;
  const factions = m.base === 'faccoes' ? new Map(factionResults(m).map((r) => [r.id, r])) : null;
  const last = m.log.at(-1);
  const special = (s: Seat) => isHostile(s.role) && m.scenario !== 'todos';
  const order = [...m.seats].sort((a, b) =>
    factions ? a.role.localeCompare(b.role) || (factions.get(b.player.id)!.net - factions.get(a.player.id)!.net) : Number(special(b)) - Number(special(a)) || Number(b.alive) - Number(a.alive),
  );
  const detail = (s: Seat) => {
    if (factions) {
      const r = factions.get(s.player.id)!;
      return `${roleName(s.role, m)}. ${r.perfect ? 'Achou a facção inteira' : `Acertou ${r.hits}, errou ${r.misses}`}`;
    }
    const parts = [m.scenario === 'todos' ? '' : roleName(s.role, m)];
    // A palavra comum já está no alto; aqui só entra o que foge dela.
    if (s.item && s.item !== m.content.truth && m.content.kind !== 'perguntas' && m.content.kind !== 'historias') parts.push(s.item);
    // 'O impostor' e 'O blefador' vinham em `main` nas partidas salvas pela versão 1.0.0.
    if (special(s) && !s.item && s.secret.main && !['O impostor', 'O blefador'].includes(s.secret.main)) parts.push(`pista: ${s.secret.main}`);
    if (BASE_MODES[m.base].ballot === 'eliminacao') {
      if (m.options.format === 'eliminacao' && !s.alive) parts.push(`saiu na rodada ${m.log.find((l) => l.outs.includes(s.player.id))!.number}`);
      if (m.options.format === 'unica' && special(s)) parts.push(s.alive ? 'escapou' : 'a roda pegou');
      if (m.options.format === 'unica' && !special(s) && !s.alive) parts.push('saiu por engano');
    }
    const ballot = last?.ballots[s.player.id]?.[0];
    if (m.options.voting === 'digital' && ballot && m.options.format === 'unica' && !ballot.startsWith('#')) parts.push(`votou em ${m.seats.filter((x) => last!.ballots[s.player.id]!.includes(x.player.id)).map((x) => x.player.name).join(', ')}`);
    return parts.filter(Boolean).join(', ');
  };
  return (
    <section>
      <ul className="roll">
        {order.map((s) => {
          const won = o.winners.includes(s.player.id);
          const pts = o.points[s.player.id] ?? 0;
          return (
            <li key={s.player.id} className={`${special(s) ? 'bad' : ''} ${won ? 'win' : ''}`}>
              <Face id={s.player.avatar} />
              <div><p className="nm">{s.player.name}</p><p className="rl">{detail(s)}</p></div>
              {m.options.scoring ? <span className="pt num" aria-label={`${pts} pontos`}>{pts > 0 ? `+${pts}` : '0'}</span> : <span className="pt">{won ? 'Venceu' : ''}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
