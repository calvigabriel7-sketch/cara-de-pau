import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import type { Paper } from '../../engine/modes';
import { guardBack, useNav } from '../../store/nav';
import { Icon, type IconName } from './Icon';

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: 'full' | 'line' | 'danger';
  size?: 'big' | 'slim';
  paper?: Paper;
  icon?: IconName;
  /** Sem som próprio (quem chama toca outro). */
  quiet?: boolean;
}

export function Btn({ kind = 'full', size, paper, icon, quiet, className = '', onClick, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={`btn ${kind === 'full' ? '' : kind} ${size ?? ''} ${paper ? `p-${paper}` : ''} ${className}`}
      onClick={(e) => {
        if (!quiet) sfx.tap();
        buzz(12);
        onClick?.(e);
      }}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  );
}

export const IconBtn = ({ icon, label, onClick, className = '', ...rest }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    className={`icon-btn ${className}`}
    aria-label={label}
    onClick={(e) => {
      sfx.tap();
      onClick?.(e);
    }}
    {...rest}
  >
    <Icon name={icon} />
  </button>
);

/** Moldura das telas com barra de título, corpo rolável e rodapé ao alcance do polegar. */
export function Screen({ title, side, onBack, foot, fit, children }: { title: ReactNode; side?: ReactNode; onBack?: (() => void) | null; foot?: ReactNode; fit?: boolean; children: ReactNode }) {
  const back = useNav((s) => s.back);
  return (
    <div className="screen">
      <header className="bar">
        {onBack !== null && <IconBtn icon="voltar" label="Voltar" onClick={onBack ?? back} />}
        <h1>{title}</h1>
        <div className="side">{side}</div>
      </header>
      <main className={`body ${fit ? 'fit' : ''}`}>{children}</main>
      {foot && <footer className="foot">{foot}</footer>}
    </div>
  );
}

/** Folha que sobe da borda de baixo. Fecha no fundo, no X, no Esc e no Voltar do aparelho. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, a[href]')];
      const first = items[0];
      const last = items.at(-1);
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    addEventListener('keydown', key);
    const release = guardBack(() => (close.current(), true));
    return () => {
      removeEventListener('keydown', key);
      release();
      before?.focus?.();
    };
  }, []);
  // Fica direto na moldura do app: não rola junto com a tela nem é cortada por ela.
  return createPortal(
    <>
      <motion.div className="shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.14 }} onClick={onClose} />
      <motion.div
        ref={ref} tabIndex={-1} className="sheet" role="dialog" aria-modal="true" aria-labelledby={id}
        initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 38 }}
      >
        <header>
          <h2 id={id}>{title}</h2>
          <IconBtn icon="fechar" label="Fechar" onClick={onClose} />
        </header>
        <div className="in">{children}</div>
      </motion.div>
    </>,
    document.querySelector('.app')!,
  );
}

export function Confirm({ title, text, yes, no = 'Cancelar', danger = true, onYes, onClose }: { title: string; text: string; yes: string; no?: string; danger?: boolean; onYes: () => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p>{text}</p>
      <Btn kind={danger ? 'danger' : 'full'} onClick={onYes}>{yes}</Btn>
      <Btn kind="line" onClick={onClose}>{no}</Btn>
    </Sheet>
  );
}

export const Switch = ({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) => (
  <button
    type="button" role="switch" aria-checked={on} aria-label={label} className="switch"
    onClick={() => {
      sfx.toggle(!on);
      onChange(!on);
    }}
  />
);

export function Stepper({ value, min, max, label, onChange }: { value: number; min: number; max: number; label: string; onChange: (n: number) => void }) {
  const step = (d: number) => {
    sfx.toggle(d > 0);
    onChange(value + d);
  };
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Menos: ${label}`} disabled={value <= min} onClick={() => step(-1)}><Icon name="menos" /></button>
      <output className="num" aria-live="polite">{value}</output>
      <button type="button" aria-label={`Mais: ${label}`} disabled={value >= max} onClick={() => step(1)}><Icon name="mais" /></button>
    </div>
  );
}

export function Choice<T extends string | number | boolean>({ value, choices, label, onChange }: { value: T; choices: [T, string][]; label: string; onChange: (v: T) => void }) {
  return (
    <div className="choice" role="radiogroup" aria-label={label}>
      {choices.map(([v, text]) => (
        <button
          key={String(v)} type="button" role="radio" aria-checked={v === value} className="pick"
          onClick={() => {
            sfx.tap();
            onChange(v);
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
