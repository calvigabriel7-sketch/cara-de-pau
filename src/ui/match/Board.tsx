import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Id, Stroke } from '../../engine/types';
import { shareFile } from '../share';

/** Espessura do traço em relação ao lado do quadro: igual em qualquer aparelho. */
const LINE = 0.0135;
/** Distância mínima entre pontos (de 0 a 1000). Corta tremido e economiza espaço. */
const STEP = 5;
const MAX_POINTS = 900;

function paintStroke(g: CanvasRenderingContext2D, pts: number[], side: number, from = 0) {
  const k = side / 1000;
  g.beginPath();
  if (pts.length === 2) {
    g.arc(pts[0]! * k, pts[1]! * k, (side * LINE) / 2, 0, Math.PI * 2);
    g.fill();
    return;
  }
  const start = Math.max(0, from);
  g.moveTo(pts[start]! * k, pts[start + 1]! * k);
  for (let i = start + 2; i < pts.length; i += 2) g.lineTo(pts[i]! * k, pts[i + 1]! * k);
  g.stroke();
}

function setup(g: CanvasRenderingContext2D, side: number, color: string) {
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = side * LINE;
  g.lineCap = g.lineJoin = 'round';
}

/** Tintas da opção "uma cor para cada um": escuras o bastante para o papel branco. */
const INKS = ['#c2210f', '#0b62b8', '#1d7a34', '#8a3ec2', '#c25a00', '#00767a', '#b3176b', '#5a4300', '#3a3fb5', '#6b7a00', '#7a1f1f', '#2f4f4f'];
export type Inks = Record<Id, string>;
export const inksFor = (ids: readonly Id[]): Inks => Object.fromEntries(ids.map((id, i) => [id, INKS[i % INKS.length]!]));

export function paint(g: CanvasRenderingContext2D, strokes: Stroke[], side: number, highlight?: Id | null, inks?: Inks) {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, side, side);
  for (const s of strokes) {
    const on = highlight === s.by;
    setup(g, side, on ? '#e0301a' : highlight ? '#bdb7ae' : (inks?.[s.by] ?? '#140f0c'));
    paintStroke(g, s.pts, side);
  }
}

/** Quadro quadrado que ocupa o espaço disponível. Sem `onStroke`, é só para olhar. */
export function Board({ strokes, by, locked = false, highlight, inks, label, onStroke, size }: { strokes: Stroke[]; by?: Id; locked?: boolean; highlight?: Id | null; inks?: Inks | undefined; label: string; onStroke?: (pts: number[]) => void; size?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [auto, setAuto] = useState(0);
  const side = size ?? auto;
  const mine = (by && inks?.[by]) ?? '#140f0c';
  const live = useRef<number[] | null>(null);
  const pointer = useRef<number | null>(null);
  const send = useRef(onStroke);
  send.current = onStroke;

  useLayoutEffect(() => {
    if (size || !box.current) return;
    const read = () => box.current && setAuto(Math.floor(Math.min(box.current.clientWidth, box.current.clientHeight)));
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [size]);

  const ctx = useCallback(() => {
    const g = canvas.current!.getContext('2d')!;
    g.setTransform(canvas.current!.width / side, 0, 0, canvas.current!.height / side, 0, 0);
    return g;
  }, [side]);

  useLayoutEffect(() => {
    if (!side || !canvas.current) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    if (canvas.current.width !== Math.round(side * dpr)) {
      canvas.current.width = canvas.current.height = Math.round(side * dpr);
    }
    paint(ctx(), strokes, side, highlight, inks);
    if (live.current) {
      setup(ctx(), side, mine);
      paintStroke(ctx(), live.current, side);
    }
  }, [strokes, side, highlight, ctx, inks, mine]);

  const finish = useCallback(() => {
    const pts = live.current;
    live.current = null;
    pointer.current = null;
    if (pts) send.current?.(pts);
  }, []);

  // Acabou o tempo no meio de um traço: ele fica como está.
  useEffect(() => {
    if (locked) finish();
  }, [locked, finish]);
  // Trocar de app também encerra o traço, senão ele continuaria ao voltar.
  useEffect(() => {
    document.addEventListener('visibilitychange', finish);
    return () => document.removeEventListener('visibilitychange', finish);
  }, [finish]);

  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    const f = (v: number) => Math.round(Math.min(1000, Math.max(0, v * 1000)));
    return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)];
  };

  return (
    <div className={`easel ${onStroke ? '' : 'static'}`} ref={box}>
      {side > 0 && (
        <canvas
          ref={canvas} role="img" aria-label={label} style={{ width: side, height: side }}
          onPointerDown={(e) => {
            if (!onStroke || locked || !by || pointer.current !== null || e.button !== 0) return;
            pointer.current = e.pointerId;
            // Sem captura (toque sintético ou ponteiro já solto) o traço ainda funciona dentro do quadro.
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch { /* segue sem captura */ }
            live.current = at(e);
            setup(ctx(), side, mine);
            paintStroke(ctx(), live.current, side);
          }}
          onPointerMove={(e) => {
            const pts = live.current;
            if (!pts || e.pointerId !== pointer.current) return;
            const from = pts.length - 2;
            const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
            for (const p of list.length ? list : [e.nativeEvent]) {
              const [x, y] = at(p);
              if (pts.length < MAX_POINTS * 2 && Math.hypot(x - pts.at(-2)!, y - pts.at(-1)!) >= STEP) pts.push(x, y);
            }
            if (pts.length - 2 > from) {
              setup(ctx(), side, mine);
              paintStroke(ctx(), pts, side, from);
            }
          }}
          onPointerUp={(e) => e.pointerId === pointer.current && finish()}
          onPointerCancel={(e) => e.pointerId === pointer.current && finish()}
        />
      )}
    </div>
  );
}

/** Gera a imagem com o desenho e o tema embaixo, e abre o compartilhar (ou baixa). */
export async function saveDrawing(strokes: Stroke[], title: string, credit: string, inks?: Inks) {
  const side = 1400;
  const c = document.createElement('canvas');
  c.width = side;
  c.height = side + 220;
  const g = c.getContext('2d')!;
  paint(g, strokes, side, null, inks);
  g.fillStyle = '#ffc92e';
  g.fillRect(0, side, side, 220);
  g.fillStyle = '#140f0c';
  g.textBaseline = 'middle';
  g.font = '900 110px Londrina';
  g.fillText(title, 56, side + 88, side - 112);
  g.font = '600 44px Atkinson';
  g.fillText(credit, 58, side + 176);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não deu para gerar a imagem.');
  await shareFile(blob, `desenho-${title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`);
}
