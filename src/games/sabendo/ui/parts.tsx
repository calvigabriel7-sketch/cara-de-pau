/** Peças das telas de pergunta: placar corrido, confronto, relógio e ajudas. */
import { useEffect, useState, type ReactNode } from 'react';
import { buzz, sfx } from '../../../audio/sounds';
import { remaining } from '../../../engine/clock';
import type { Clock, Id } from '../../../engine/types';
import { Face } from '../../../ui/art/Face';
import { Sheet } from '../../../ui/components/basics';
import { useRemaining } from '../../../ui/components/ClockView';
import { Icon, type IconName } from '../../../ui/components/Icon';
import { PeoplePicker } from '../../../ui/components/People';
import { Lives, now } from '../../../ui/game/kit';
import { playerOf } from '../../engine-kit';
import type { Play } from '../../types';
import { seriesOf } from '../card';
import { sideOf, turnOf } from '../core';
import { begin, catChoices, catName, moveOn } from '../engine';
import { canHelp, HELPS_FOR, useHelp as spend } from '../helps';
import { nowFight } from '../bracket';
import { fightScore, isSudden } from '../modes/duelo';
import { isFinale } from '../score';
import type { Fight, Help, Level, SabendoState } from '../types';

export type P = { game: SabendoState; play: Play<SabendoState> };

export const LEVEL_NAMES: Record<Level, string> = { facil: 'Fácil', medio: 'Média', dificil: 'Difícil', especialista: 'Especialista' };
export const isTeams = (g: SabendoState) => g.mode === 'equipes';
export const nameOfSide = (g: SabendoState, id: Id) => sideOf(g, id).name;
export const plural = (n: number, one: string, many: string) => `${n} ${Math.abs(n) === 1 ? one : many}`;
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

/** Rosto da pessoa ou bandeira do time. */
export function Mark({ g, id }: { g: SabendoState; id: Id }) {
  const side = sideOf(g, id);
  if (!isTeams(g)) return <Face id={playerOf(g, id).avatar} />;
  return <span className={`team-flag p-${side.paper}`} aria-hidden="true">{side.name.slice(0, 1).toUpperCase()}</span>;
}

/**
 * Da resposta para a próxima pergunta com um toque só. A parada antes da pergunta aparece quando há o
 * que decidir ou anunciar: ajuda de categoria, rodada final, vez no relâmpago.
 */
export const straight = (g: SabendoState) => g.stage === 'vez' && g.mode !== 'relampago' && !canHelp(g, 'categoria') && !(isFinale(g) && g.turn === g.order.findIndex((id) => g.outAt[id] === undefined));
export const advance = (g: SabendoState): SabendoState => { const n = moveOn(g); return straight(n) ? begin(n, now()) : n; };

// ── Placar ──────────────────────────────────────────────────────────────────

const value = (g: SabendoState, id: Id): ReactNode => (g.mode === 'sobrevivencia' ? <Lives left={g.lives[id]!} total={g.options.lives} /> : g.score[id]);
const byRank = (g: SabendoState) => [...g.sides].sort((a, b) => Number(g.outAt[a.id] !== undefined) - Number(g.outAt[b.id] !== undefined) || (g.mode === 'sobrevivencia' ? g.lives[b.id]! - g.lives[a.id]! : 0) || g.score[b.id]! - g.score[a.id]!);

/** Placar em uma linha, sempre com quem está na vez; o toque abre inteiro. */
export function Tally({ g }: { g: SabendoState }) {
  const [open, setOpen] = useState(false);
  const rank = byRank(g);
  const turn = turnOf(g);
  const few = isTeams(g) ? 6 : 4;
  // Os primeiros e, se não estiver entre eles, quem joga agora no lugar do último.
  const shown = rank.slice(0, few);
  if (!shown.some((s) => s.id === turn)) shown[shown.length - 1] = sideOf(g, turn);
  return (
    <>
      <button type="button" className="scorebar" aria-label="Ver o placar inteiro" onClick={() => (sfx.tap(), setOpen(true))}>
        {shown.map((s) => <span key={s.id} className={`${s.id === turn ? 'now' : ''} ${g.outAt[s.id] !== undefined ? 'out' : ''}`}><Mark g={g} id={s.id} /><b className="num">{value(g, s.id)}</b></span>)}
      </button>
      {open && (
        <Sheet title="Placar" onClose={() => setOpen(false)}>
          <ul className="rank" aria-label="Placar">
            {rank.map((s, i) => <li key={s.id} className={g.outAt[s.id] !== undefined ? 'gone' : ''}><span className="pl num">{i + 1}</span><Mark g={g} id={s.id} /><span className="nm">{s.name}</span><span className="pt num">{value(g, s.id)}</span></li>)}
          </ul>
        </Sheet>
      )}
    </>
  );
}

// ── Duelo ───────────────────────────────────────────────────────────────────

/** Bolinhas até sete perguntas; acima disso, o número basta. */
function Pips({ hits, total }: { hits: boolean[]; total: number }) {
  const n = Math.max(total, hits.length);
  if (n > 7) return null;
  return <span className="pips" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} className={hits[i] === undefined ? '' : hits[i] ? 'yes' : 'no'} />)}</span>;
}

/** Duelo em andamento, ou o que acabou de terminar. */
export const shownFight = (g: SabendoState): Fight => (g.stage === 'resposta' ? g.bracket!.phases.at(-1)!.findLast((f) => f.hits[0].length + f.hits[1].length > 0)! : nowFight(g.bracket!)!);

export function Versus({ g }: { g: SabendoState }) {
  const f = shownFight(g);
  const [x, y] = fightScore(f);
  const by = g.stage === 'pergunta' || g.stage === 'resposta' ? g.q!.by : null;
  const total = seriesOf(g.options);
  return (
    <div className="versus-bar" role="img" aria-label={`${nameOfSide(g, f.a)} ${x}, ${nameOfSide(g, f.b)} ${y}`}>
      <div className={by === f.a ? 'now' : ''}><Mark g={g} id={f.a} /><span><b>{nameOfSide(g, f.a)}</b><Pips hits={f.hits[0]} total={total} /></span></div>
      <strong className="num">{x}<i>x</i>{y}</strong>
      <div className={by === f.b ? 'now' : ''}><span><b>{nameOfSide(g, f.b)}</b><Pips hits={f.hits[1]} total={total} /></span><Mark g={g} id={f.b} /></div>
    </div>
  );
}
export const suddenDeath = (g: SabendoState) => g.mode === 'duelo' && isSudden(g, shownFight(g));

/** Chamada de quem vem agora. Time não combina com "vez de". */
export const calls = (g: SabendoState) => `${isTeams(g) ? 'Agora:' : 'Vez de'} ${nameOfSide(g, turnOf(g))}`;

// ── Relógio ─────────────────────────────────────────────────────────────────

/** Relógio em uma linha: o número e a faixa secando. Avisa também quando o tempo acabou com o app fechado. */
export function QuizClock({ clock, label, onEnd }: { clock: Clock; label?: string | undefined; onEnd: () => void }) {
  const left = useRemaining(clock, onEnd);
  useEffect(() => {
    if (remaining(clock, now()) <= 0) onEnd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const s = Math.ceil(left / 1000);
  return (
    <div className={`quiz-clock ${left <= 5000 ? 'low' : ''}`}>
      <span className="num" role="timer" aria-label={`${s} segundos`}>{s >= 100 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s}</span>
      <div className="track"><i style={{ transform: `scaleX(${Math.min(1, left / clock.total)})` }} /></div>
      {label && <b>{label}</b>}
    </div>
  );
}

// ── Ajudas ──────────────────────────────────────────────────────────────────

export const HELP_LOOK: Record<Help, { name: string; short: string; icon?: IconName; mark?: string }> = {
  metade: { name: 'Tirar duas respostas erradas', short: 'Tirar 2', mark: '-2' },
  amigo: { name: 'Perguntar a alguém', short: 'Amigo', icon: 'pessoas' },
  trocar: { name: 'Trocar a pergunta', short: 'Trocar', icon: 'desfazer' },
  dobrar: { name: 'Valer o dobro', short: 'Dobrar', mark: 'x2' },
  tempo: { name: 'Mais 15 segundos', short: 'Tempo', mark: '+15' },
  categoria: { name: 'Escolher a categoria', short: 'Categoria', icon: 'folhetos' },
  vida: { name: 'Recuperar uma vida', short: 'Vida', icon: 'coracao' },
};

/** As ajudas que dá para usar agora. Some quando não há nenhuma. */
export function Helps({ g, play, only, skip }: { g: SabendoState; play: P['play']; only?: Help[]; /** Pular a pergunta, na mesma fileira. */ skip?: (() => void) | undefined }) {
  const [ask, setAsk] = useState<null | 'amigo' | 'categoria'>(null);
  const who = turnOf(g);
  const list = HELPS_FOR[g.mode].filter((h) => (!only || only.includes(h)) && canHelp(g, h));
  const use = (h: Help, arg?: string) => { sfx.lock(); buzz(18); setAsk(null); play((s) => spend(s, h, now(), arg)); };
  if (!list.length && !ask) return null;
  return (
    <>
      <div className={`helps ${only ? 'wide' : ''}`} role="group" aria-label="Ajudas">
        {list.map((h) => {
          const l = HELP_LOOK[h];
          const n = g.helps[who]![h]!;
          return (
            <button key={h} type="button" aria-label={`${l.name}${n > 1 ? `, restam ${n}` : ''}`} onClick={() => (h === 'amigo' || h === 'categoria' ? (sfx.tap(), setAsk(h)) : use(h))}>
              {l.icon ? <Icon name={l.icon} /> : <strong>{l.mark}</strong>}
              <small>{only ? l.name : l.short}{n > 1 && ` ${n}`}</small>
            </button>
          );
        })}
        {skip && <button type="button" onClick={skip}><Icon name="seta" /><small>Pular</small></button>}
      </div>
      {ask === 'amigo' && (
        <Sheet title="Quem vai soprar?" onClose={() => setAsk(null)}>
          <p>A pessoa pode dar uma dica ou dizer a resposta. Quem confirma é você.</p>
          <PeoplePicker label="Quem vai soprar" people={g.players.filter((p) => p.id !== who)} selected={[]} onToggle={(id) => use('amigo', id)} />
        </Sheet>
      )}
      {ask === 'categoria' && (
        <Sheet title="Escolha a categoria" onClose={() => setAsk(null)}>
          <p>A pergunta continua no nível da rodada: {LEVEL_NAMES[g.up.level].toLowerCase()}.</p>
          <div className="choice">{catChoices(g).map((c) => ({ c, name: catName(g, c) })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(({ c, name }) => <button key={c} type="button" className="pick" aria-pressed={g.up.cat === c} onClick={() => use('categoria', c)}>{name}</button>)}</div>
        </Sheet>
      )}
    </>
  );
}
