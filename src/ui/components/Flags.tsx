import { useMemo, type CSSProperties } from 'react';
import type { Paper } from '../../engine/modes';

const FLAGS: Paper[] = ['amarelo', 'rosa', 'verde', 'azul', 'laranja', 'lilas'];

/** Bandeirinhas caindo, para comemorar. */
export function Flags() {
  // Valores fixos por posição: a festa é a mesma a cada desenho, sem saltos.
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    return { paper: FLAGS[i % FLAGS.length]!, style: { left: `${r(1) * 100}%`, '--d': `${2 + r(2) * 1.6}s`, '--w': `${r(3) * 0.9}s`, '--x': `${(r(4) - 0.5) * 160}px`, '--r': `${(r(5) - 0.5) * 900}deg` } as CSSProperties };
  }), []);
  return <div className="confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} className={`p-${b.paper}`} style={b.style} />)}</div>;
}
