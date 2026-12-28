import { useRef, type PointerEvent, type ReactNode } from 'react';

/** Toque de verdade é curto e no lugar. Dedo apoiado para segurar o celular não conta. */
const TAP_MS = 700;
const TAP_PX = 45;
/** Dois toques colados, de duas pessoas ou de um dedo que quicou, valem um só. */
const GAP_MS = 250;

/**
 * A tela inteira em dois botões, um em cima e um embaixo, com o conteúdo no meio. Dá para acertar sem
 * olhar e com outro dedo apoiado na tela, por isso ouve cada dedo em separado em vez de esperar o clique.
 */
export function Halves({ up, down, onUp, onDown, noDown = false, children }: { up: string; down: string; onUp: () => void; onDown: () => void; noDown?: boolean; children: ReactNode }) {
  const fingers = useRef(new Map<number, { at: number; x: number; y: number }>());
  const last = useRef(-GAP_MS);
  const tap = (at: number, act: () => void) => {
    if (at - last.current < GAP_MS) return;
    last.current = at;
    act();
  };
  const half = (act: () => void) => ({
    onPointerDown: (e: PointerEvent) => void fingers.current.set(e.pointerId, { at: e.timeStamp, x: e.clientX, y: e.clientY }),
    onPointerCancel: (e: PointerEvent) => void fingers.current.delete(e.pointerId),
    onPointerUp: (e: PointerEvent) => {
      const f = fingers.current.get(e.pointerId);
      fingers.current.delete(e.pointerId);
      if (f && e.timeStamp - f.at < TAP_MS && Math.hypot(e.clientX - f.x, e.clientY - f.y) < TAP_PX) tap(e.timeStamp, act);
    },
    // Teclado e leitor de tela chegam como clique sem dedo.
    onClick: (e: { detail: number; timeStamp: number }) => { if (e.detail === 0) tap(e.timeStamp, act); },
  });
  return (
    <div className="halves">
      <button type="button" className="up" {...half(onUp)}><span>{up}</span></button>
      <button type="button" className="down" disabled={noDown} {...half(onDown)}><span>{down}</span></button>
      <div className="over">{children}</div>
    </div>
  );
}
