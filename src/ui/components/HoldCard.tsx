import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { buzz, sfx } from '../../audio/sounds';
import type { Paper } from '../../engine/modes';
import type { Player, Secret } from '../../engine/types';
import { Face } from '../art/Face';
import { Icon } from './Icon';

/** Tamanho da letra pelo comprimento do texto: pergunta e premissa são bem maiores que palavra. */
const fontFor = (t: string) => {
  const longest = Math.max(...t.split(/\s+/).map((w) => w.length));
  const base = t.length <= 12 ? 4 : t.length <= 22 ? 3.1 : t.length <= 45 ? 2.35 : t.length <= 80 ? 1.85 : 1.6;
  return `${Math.min(base, 38 / Math.max(longest, 1))}rem`;
};

/** Tempo em que o folheto novo ignora o toque, para ninguém abrir o do próximo sem querer. */
const ARM_MS = 500;
/** Tempo mínimo aberto para contar como "viu". */
const SEEN_MS = 300;

/**
 * O folheto secreto. O segredo só existe na página enquanto o dedo está na tela: ao soltar,
 * sair do app, trocar de aba ou bloquear a tela, o texto é removido na hora. Aparência, som,
 * vibração e tempos são os mesmos para todos os papéis.
 */
export function HoldCard({ player, secret, paper, compact, onSeen }: { player: Player; secret: Secret; paper: Paper; compact?: boolean; onSeen?: () => void }) {
  const [open, setOpen] = useState(false);
  const openedAt = useRef(0);
  const mountedAt = useRef(Date.now());
  const isOpen = useRef(false);
  const page = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    if (isOpen.current || Date.now() - mountedAt.current < ARM_MS || document.visibilityState !== 'visible') return;
    isOpen.current = true;
    openedAt.current = Date.now();
    setOpen(true);
    sfx.open();
    buzz(18);
  }, []);

  const hide = useCallback(() => {
    if (!isOpen.current) return;
    isOpen.current = false;
    setOpen(false);
    sfx.close();
    if (Date.now() - openedAt.current >= SEEN_MS) onSeen?.();
  }, [onSeen]);

  useEffect(() => {
    const events = ['blur', 'pagehide', 'pointerup', 'pointercancel', 'touchend', 'touchcancel', 'resize'] as const;
    for (const e of events) addEventListener(e, hide);
    document.addEventListener('visibilitychange', hide);
    document.addEventListener('freeze', hide);
    return () => {
      for (const e of events) removeEventListener(e, hide);
      document.removeEventListener('visibilitychange', hide);
      document.removeEventListener('freeze', hide);
    };
  }, [hide]);

  // Antes de aparecer: encolhe a letra até a maior palavra caber na largura e o texto todo na altura.
  useLayoutEffect(() => {
    const el = page.current;
    if (!open || !el) return;
    const main = el.querySelector<HTMLElement>('.main')!;
    if (main.scrollWidth > main.clientWidth) el.style.setProperty('--word', ((main.clientWidth / main.scrollWidth) * 0.98).toFixed(3));
    const last = el.lastElementChild as HTMLElement;
    const limit = el.clientHeight - parseFloat(getComputedStyle(el).paddingBottom);
    for (let fit = 0.95; last.offsetTop + last.offsetHeight > limit + 1 && fit > 0.55; fit -= 0.05) el.style.setProperty('--fit', fit.toFixed(2));
    return () => {
      el.style.removeProperty('--word');
      el.style.removeProperty('--fit');
    };
  }, [open]);

  return (
    <div
      className={`hold ${open ? 'open' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`Segure para ver o segredo de ${player.name}`}
      onPointerDown={(e) => {
        if (e.button === 0 && e.isPrimary) show();
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          show();
        }
      }}
      onKeyUp={hide}
      onBlur={hide}
    >
      <div className={`folheto p-${paper} ${compact ? 'compact' : ''}`}>
        <div ref={page} className="page-in" aria-live="polite">
          {open && (
            <>
              {/* Os mesmos elementos para todos os papéis; os vazios não ocupam espaço. */}
              <p className="role">{secret.role}</p>
              <p className="kicker">{secret.kicker}</p>
              <p className="main" style={{ '--fs': fontFor(secret.main) } as React.CSSProperties}>{secret.main}</p>
              <p className="note">{secret.note}</p>
            </>
          )}
        </div>
        <div className="cover" aria-hidden={open}>
          <Face id={player.avatar} />
          <p className="name">{player.name}</p>
        </div>
      </div>
      <div className="thumb"><Icon name="polegar" />{open ? 'Solte para esconder' : 'Segure para ver'}</div>
    </div>
  );
}
