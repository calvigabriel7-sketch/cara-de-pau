/** Peças de tela que os jogos compartilham. */
import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { remaining } from '../../engine/clock';
import { deviceRng } from '../../engine/rng';
import type { Clock, Id, Player } from '../../engine/types';
import { familyOf } from '../../games/families';
import type { GameState } from '../../games/types';
import { useSettings } from '../../store/settings';
import { Face } from '../art/Face';
import { Btn, IconBtn, Screen, Sheet } from '../components/basics';
import { useRemaining } from '../components/ClockView';
import { Gate } from '../components/People';
import { Rules } from '../components/Rules';
import { useExit } from '../match/shared';
import { listing } from '../../games/catalog';

export const rng = deviceRng;
export const now = () => Date.now();

/** Moldura das etapas: título, regras a um toque e o X de encerrar. Não há Voltar durante o jogo. */
export function Stage({ g, title, foot, fit, children }: { g: GameState; title: ReactNode; foot?: ReactNode; fit?: boolean; children: ReactNode }) {
  const exit = useExit();
  const [rules, setRules] = useState(false);
  const variant = (g.options as { mode?: string }).mode;
  return (
    <>
      <div className={`fam fam-${familyOf(g.game).id} screen`}>
        <Screen
          title={title} onBack={null} foot={foot} {...(fit ? { fit } : {})}
          side={<><IconBtn icon="folhetos" label="Regras" onClick={() => setRules(true)} /><IconBtn icon="fechar" label="Encerrar a partida" onClick={exit} /></>}
        >
          {children}
        </Screen>
      </div>
      {rules && <Sheet title={listing(g.game, variant).name} onClose={() => setRules(false)}><Rules id={g.game} variant={variant} /></Sheet>}
    </>
  );
}

/**
 * Etapa que só uma pessoa pode ver: antes, uma tela neutra com o nome dela. Sair do app no meio
 * volta para a tela neutra e descarta o que estava pela metade.
 */
export function Private({ g, player, title, text, button = 'Sou eu', children }: { g: GameState; player: Player; title: ReactNode; text: string; button?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const hide = () => document.visibilityState !== 'visible' && setOpen(false);
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  if (open) return <>{children}</>;
  return (
    <Stage g={g} title={title} fit foot={<Btn onClick={() => setOpen(true)}>{button}</Btn>}>
      <Gate player={player} text={text} />
    </Stage>
  );
}

/** De quem é a vez, bem grande. */
export const Turn = ({ player, act, help }: { player: Player; act: string; help?: string }) => (
  <motion.div className="on-turn" key={player.id} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }}>
    <Face id={player.avatar} />
    <h2>{player.name}</h2>
    <p className="act">{act}</p>
    {help && <p className="muted">{help}</p>}
  </motion.div>
);

/** Carta grande com o texto da vez. A `key` faz a carta nova entrar girando. */
export function PlayCard({ text, kicker, paper, small, children }: { text: string; kicker?: string; paper: string; small?: string; children?: ReactNode }) {
  const size = text.length <= 26 ? 'xl' : text.length <= 60 ? 'lg' : text.length <= 110 ? 'md' : 'sm';
  return (
    <motion.div key={text} className={`play-card p-${paper}`} initial={{ rotateY: 80, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.26, ease: 'easeOut' }}>
      {kicker && <p className="kicker">{kicker}</p>}
      <p className={`say ${size}`}>{text}</p>
      {small && <p className="fine">{small}</p>}
      {children}
    </motion.div>
  );
}

/** Placar ou vidas em uma linha, com quem saiu apagado. */
export function Strip({ players, now: turn, value, out = [], label }: { players: readonly Player[]; now?: Id | undefined; value?: (id: Id) => ReactNode; out?: readonly Id[]; label: string }) {
  return (
    <ul className="strip" aria-label={label}>
      {players.map((p) => (
        <li key={p.id} className={`${turn === p.id ? 'now' : ''} ${out.includes(p.id) ? 'out' : ''}`} aria-current={turn === p.id ? 'step' : undefined}>
          <Face id={p.avatar} /><b>{p.name}</b>{value && <span className="num">{value(p.id)}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Vidas como marcas de goiva; a perdida fica vazada. */
export const Lives = ({ left, total }: { left: number; total: number }) => (
  <span className="lives" role="img" aria-label={`${left} de ${total} vidas`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}</span>
);

/**
 * Contagem de entrada: três, dois, um. Com animações desligadas, um instante só, a não ser que a
 * pessoa precise desse tempo para se ajeitar (`needed`).
 */
export function Countdown({ from = 3, text, needed = false, onDone }: { from?: number; text: string; needed?: boolean; onDone: () => void }) {
  const calm = !useSettings((s) => s.motion) && !needed;
  const [n, setN] = useState(calm ? 1 : from);
  useEffect(() => {
    sfx.tick();
    buzz(20);
    const t = setTimeout(() => (n > 1 ? setN(n - 1) : onDone()), calm ? 350 : 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return (
    <div className="countdown" role="timer" aria-label={text}>
      <motion.b key={n} className="num" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.22 }}>{n}</motion.b>
      <p>{text}</p>
    </div>
  );
}

/**
 * Relógio que ocupa a largura toda: número enorme e a faixa secando. Com `late`, também avisa quando o
 * tempo acabou com o app fechado; sem isso a vez ficaria parada no zero.
 */
export function BigClock({ clock, onEnd, late = false }: { clock: Clock; onEnd?: () => void; late?: boolean }) {
  const left = useRemaining(clock, onEnd);
  useEffect(() => {
    if (late && remaining(clock, now()) <= 0) onEnd?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const s = Math.ceil(left / 1000);
  return (
    <div className={`big-clock ${left <= 5000 ? 'low' : ''}`}>
      <span className="num" role="timer" aria-label={`${s} segundos`}>{s >= 100 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s}</span>
      <div className="track"><i style={{ transform: `scaleX(${left / clock.total})` }} /></div>
    </div>
  );
}

/** Marca várias pessoas de uma vez (quem já fez, quem acertou). */
export function Tick({ people, on, onToggle, label }: { people: readonly Player[]; on: readonly Id[]; onToggle: (id: Id) => void; label: string }) {
  return (
    <div className="ticks" role="group" aria-label={label}>
      {people.map((p) => (
        <button key={p.id} type="button" aria-pressed={on.includes(p.id)} onClick={() => (sfx.toggle(!on.includes(p.id)), buzz(8), onToggle(p.id))}>
          <Face id={p.avatar} /><b>{p.name}</b>
        </button>
      ))}
    </div>
  );
}
