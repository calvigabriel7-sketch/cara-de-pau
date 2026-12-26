import { useEffect, useRef, useState } from 'react';
import { buzz, sfx } from '../../audio/sounds';
import { formatClock, remaining } from '../../engine/clock';
import type { Clock } from '../../engine/types';
import { Icon } from './Icon';

/** Mede o tempo restante pelo horário real; os tiques só servem para redesenhar. `silent` quando outro já faz o som. */
export function useRemaining(clock: Clock | null, onEnd?: () => void, silent = false): number {
  const [left, setLeft] = useState(() => (clock ? remaining(clock, Date.now()) : 0));
  const last = useRef(-1);
  const end = useRef(onEnd);
  end.current = onEnd;
  const endsAt = clock?.endsAt ?? null;
  const parked = clock?.left ?? 0;

  useEffect(() => {
    if (!clock) return;
    const wasOver = remaining(clock, Date.now()) <= 0;
    let done = wasOver;
    const read = () => {
      const ms = remaining(clock, Date.now());
      setLeft(ms);
      const s = Math.ceil(ms / 1000);
      if (endsAt !== null && s !== last.current) {
        if (s > 0 && s <= 5 && last.current !== -1 && !silent) sfx.tick();
        last.current = s;
      }
      if (ms <= 0 && !done) {
        done = true;
        if (!silent) {
          sfx.timeUp();
          buzz([120, 70, 120]);
        }
        end.current?.();
      }
    };
    read();
    if (endsAt === null) return;
    const timer = setInterval(read, 200);
    // Ao voltar do segundo plano, corrige na hora em vez de esperar o próximo tique.
    document.addEventListener('visibilitychange', read);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', read);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt, parked]);

  return left;
}

export function ClockView({ clock, onToggle, onAdd }: { clock: Clock; onToggle: () => void; onAdd?: () => void }) {
  const left = useRemaining(clock);
  const running = clock.endsAt !== null && left > 0;
  return (
    <div className={`clock ${left <= 10_000 ? 'low' : ''}`}>
      <div className="time num" role="timer" aria-label={`Tempo restante: ${formatClock(left)}`}>{formatClock(left)}</div>
      <div className="acts">
        {onAdd && <button type="button" onClick={onAdd} aria-label="Mais 30 segundos">+30</button>}
        {left > 0 && <button type="button" className="play" onClick={onToggle} aria-label={running ? 'Pausar' : 'Iniciar o tempo'}><Icon name={running ? 'pausar' : 'tocar'} /></button>}
      </div>
      <div className="track"><i style={{ transform: `scaleX(${left / clock.total})` }} /></div>
    </div>
  );
}

export function MiniClock({ clock, onEnd }: { clock: Clock; onEnd?: () => void }) {
  const left = useRemaining(clock, onEnd);
  return (
    <div className={`clock mini ${left <= 5000 ? 'low' : ''}`}>
      <div className="time num" role="timer">{formatClock(left)}</div>
      <div className="track"><i style={{ transform: `scaleX(${left / clock.total})` }} /></div>
    </div>
  );
}
