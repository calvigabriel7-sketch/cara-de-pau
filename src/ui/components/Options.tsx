import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import { OPTION_GROUPS, type OptionMeta, type OptionValue, type Preset } from '../../engine/option-types';
import { OWN_PACK, type PackInfo } from '../../games/types';
import { Btn, Choice, Sheet, Stepper, Switch } from './basics';
import { Icon } from './Icon';

const seconds = (s: number) => (s === 0 ? 'Sem tempo' : s < 60 ? `${s} s` : s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

// As configurações de cada jogo têm tipo próprio; aqui dentro são só chave e valor.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;
type Values = Record<string, OptionValue>;

export interface OptionsProps {
  metas: Record<string, OptionMeta<Loose>>;
  /** As que o jogo tem, já filtradas pelo que faz sentido agora. */
  keys: string[];
  quick: string[];
  value: Values;
  defaults: Values;
  players: number;
  presets: Preset<Loose>[];
  packs?: { list: PackInfo[]; own: number; onOwn: () => void; /** Categorias que a turma criou, quando o jogo as separa. */ mine?: { id: string; name: string; count: number }[] };
  onChange: (key: string, v: OptionValue) => void;
  /** Aplica um conjunto pronto, sem mexer no que ele não menciona. */
  onPreset: (patch: Values) => void;
  onReset: () => void;
}

const same = (a: OptionValue | undefined, b: OptionValue | undefined) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x) => b.includes(x)) : a === b);

export function Options(p: OptionsProps) {
  const [more, setMore] = useState(false);
  const quick = p.quick.filter((k) => p.keys.includes(k));
  const extra = p.keys.filter((k) => !quick.includes(k));
  const touched = [...new Set(p.presets.flatMap((x) => Object.keys(x.patch)))];
  const full = (x: Preset<Loose>): Values => Object.fromEntries(touched.map((k) => [k, (x.patch as Values)[k] ?? p.defaults[k]!]));
  const active = p.presets.find((x) => Object.entries(full(x)).every(([k, v]) => same(p.value[k], v)))?.id ?? 'proprio';
  const changed = Object.keys(p.defaults).some((k) => !same(p.value[k], p.defaults[k]));
  const row = (k: string) => <Option key={k} k={k} {...p} />;

  return (
    <>
      {p.presets.length > 0 && (
        <div className="presets" role="radiogroup" aria-label="Jeito de jogar">
          {p.presets.map((x) => <button key={x.id} type="button" role="radio" aria-checked={active === x.id} onClick={() => (sfx.tap(), p.onPreset(full(x)))}>{x.name}</button>)}
          <button type="button" role="radio" aria-checked={active === 'proprio'} onClick={() => (sfx.tap(), setMore(true))}>Personalizado</button>
        </div>
      )}
      <div className="opts">{quick.map(row)}</div>
      {extra.length > 0 && (
        <button type="button" className="more" aria-expanded={more} onClick={() => (sfx.tap(), setMore(!more))}>Mais regras <Icon name="baixo" /></button>
      )}
      {more && OPTION_GROUPS.map(([id, title]) => {
        const inside = extra.filter((k) => p.metas[k]!.group === id);
        return inside.length > 0 && <section key={id} className="opt-group"><h3>{title}</h3><div className="opts">{inside.map(row)}</div></section>;
      })}
      {(more || extra.length === 0) && changed && <Btn kind="line" size="slim" onClick={p.onReset}>Voltar ao padrão</Btn>}
    </>
  );
}

function Option({ k, metas, value: options, players, packs, onChange }: OptionsProps & { k: string }) {
  const meta = metas[k]!;
  const c = meta.control;
  const set = (v: OptionValue) => onChange(k, v);
  const label = (
    <div>
      <div className="lbl">{meta.label}</div>
      {meta.help && <div className="help">{meta.help}</div>}
    </div>
  );

  if (c.type === 'toggle') return <div className="opt inline">{label}<Switch on={options[k] as boolean} label={meta.label} onChange={set} /></div>;

  if (c.type === 'stepper') {
    const bound = (b: typeof c.min) => (typeof b === 'function' ? b(options, players) : b);
    const [min, max] = [bound(c.min), bound(c.max)];
    // Mostra o que vai valer de fato com esse grupo, não o que ficou salvo de outro.
    const value = Math.min(max, Math.max(min, meta.shown?.(options, players) ?? (options[k] as number)));
    const auto = c.auto?.(players, options);
    return (
      <div className="opt inline">
        <div>
          <div className="lbl">{meta.label}</div>
          {auto !== undefined
            ? <div className="help">{value === auto ? `Recomendado para ${players} pessoas` : `O recomendado é ${auto}`}</div>
            : (value === 0 && c.zero ? <div className="help">{c.zero}</div> : meta.help && <div className="help">{meta.help}</div>)}
        </div>
        <Stepper value={value} min={min} max={max} label={meta.label} onChange={set} />
      </div>
    );
  }

  if (c.type === 'duration') return <Duration label={meta.label} {...(meta.help ? { help: meta.help } : {})} value={options[k] as number} presets={c.presets} max={c.max} onChange={set} />;

  if (c.type === 'choice') return <div className="opt">{label}<Choice value={options[k] as string | number | boolean} choices={c.choices} label={meta.label} onChange={set} /></div>;

  if (c.type === 'packs' && packs && packs.list.length > MANY) return <PackRow label={meta.label} packs={packs} value={options[k] as string[]} onChange={set} />;

  const value = options[k] as string[];
  const items: [string, string][] = c.type === 'multi' ? c.choices : (packs?.list ?? []).map((x) => [x.id, x.name]);
  const known = c.type === 'packs' && packs ? [...items.map(([v]) => v), ...(packs.own ? ['proprios'] : [])] : items.map(([v]) => v);
  const toggle = (v: string) => {
    const next = value.includes(v) ? value.filter((x) => x !== v) : [...value, v];
    // Sempre fica pelo menos um marcado entre os que aparecem.
    if (!next.some((x) => known.includes(x))) return;
    sfx.toggle(next.length > value.length);
    set(next);
  };
  const all = known.every((v) => value.includes(v));
  return (
    <div className="opt">
      <div className="opt-head">
        {label}
        {c.type === 'packs' && known.length > 5 && <button type="button" className="link" onClick={() => (sfx.tap(), set(all ? [known[0]!] : [...new Set([...value, ...known])]))}>{all ? 'Só uma' : 'Todas'}</button>}
      </div>
      <div className="choice" role="group" aria-label={meta.label}>
        {items.map(([v, text]) => <button key={v} type="button" className="pick" aria-pressed={value.includes(v)} onClick={() => toggle(v)}>{text}</button>)}
        {c.type === 'packs' && packs && packs.own > 0 && <button type="button" className="pick" aria-pressed={value.includes('proprios')} onClick={() => toggle('proprios')}>Da turma<span className="n">{packs.own}</span></button>}
      </div>
      {c.type === 'packs' && packs && <button type="button" className="link left" onClick={() => (sfx.tap(), packs.onOwn())}>{packs.own ? 'Editar as da turma' : 'Escrever as suas'}</button>}
    </div>
  );
}

/** Com mais categorias do que isso, a lista vai para uma folha à parte. */
const MANY = 12;

/** Muitas categorias: uma linha com o resumo, que abre a lista inteira. */
function PackRow({ label, packs, value, onChange }: { label: string; packs: NonNullable<OptionsProps['packs']>; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  // Na folha dá para desmarcar tudo e escolher do zero; só vale quando sobra alguma.
  const [draft, setDraft] = useState<string[]>([]);
  const mine = packs.mine ?? [];
  const list = [...packs.list, ...mine];
  const has = (v: string[], id: string) => v.includes(id) || (v.includes(OWN_PACK) && mine.some((m) => m.id === id));
  const on = (v: string[]) => list.filter((p) => has(v, p.id));
  const now = on(value);
  const mark = (next: string[]) => {
    // Todas as da turma marcadas viram uma marca só: as que forem criadas depois entram junto.
    const all = mine.every((m) => next.includes(m.id));
    const kept = [...next.filter((id) => !mine.some((m) => m.id === id)), ...(all ? [OWN_PACK] : mine.filter((m) => next.includes(m.id)).map((m) => m.id))];
    setDraft(kept);
    if (on(kept).length) onChange(kept);
  };
  const ids = (v: string[]) => on(v).map((p) => p.id);
  const toggle = (id: string) => { const was = ids(draft); sfx.toggle(!was.includes(id)); mark(was.includes(id) ? was.filter((x) => x !== id) : [...was, id]); };
  const chosen = ids(draft);
  const chips = (items: { id: string; name: string; count?: number }[], title: string) => (
    <div className="choice" role="group" aria-label={title}>
      {items.map((p) => <button key={p.id} type="button" className="pick" aria-pressed={chosen.includes(p.id)} onClick={() => toggle(p.id)}>{p.name}{p.count !== undefined && <span className="n">{p.count}</span>}</button>)}
    </div>
  );
  return (
    <div className="opt">
      <button type="button" className="item" style={{ borderBottom: 0, minHeight: 48 }} onClick={() => (sfx.tap(), setDraft(value), setOpen(true))}>
        <span><b className="lbl">{label}</b><span className="s">{now.length === list.length ? `Todas as ${list.length}` : now.length <= 3 ? now.map((p) => p.name).join(', ') : `${now.length} de ${list.length}`}</span></span>
        <Icon name="seta" className="chev" />
      </button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          <div className="row">
            <Btn kind="line" size="slim" quiet disabled={chosen.length === list.length} onClick={() => (sfx.toggle(true), mark(list.map((p) => p.id)))}>Marcar todas</Btn>
            <Btn kind="line" size="slim" quiet disabled={chosen.length === 0} onClick={() => (sfx.toggle(false), mark([]))}>Limpar</Btn>
          </div>
          {chips(packs.list, label)}
          {mine.length > 0 && <><h3>Da turma</h3>{chips(mine, 'Da turma')}</>}
          <button type="button" className="link left" onClick={() => (sfx.tap(), packs.onOwn())}>{packs.own ? 'Editar as da turma' : 'Escrever as suas'}</button>
          <Btn disabled={chosen.length === 0} onClick={() => setOpen(false)}>{chosen.length === 0 ? 'Marque pelo menos uma' : 'Pronto'}</Btn>
        </Sheet>
      )}
    </div>
  );
}

function Duration({ label, help, value, presets, max, onChange }: { label: string; help?: string; value: number; presets: number[]; max: number; onChange: (n: number) => void }) {
  const custom = !presets.includes(value);
  const step = max > 600 ? 30 : 5;
  const list = presets.map((p): [number, string] => [p, seconds(p)]);
  return (
    <div className="opt">
      <div><div className="lbl">{label}</div>{help && <div className="help">{help}</div>}</div>
      <Choice value={custom ? -1 : value} choices={[...list, [-1, custom ? `Outro: ${seconds(value)}` : 'Outro']]} label={label} onChange={(v) => onChange(v === -1 ? (custom ? value : max > 600 ? 90 : 25) : v)} />
      {custom && (
        <div className="opt inline" style={{ borderTop: 0, padding: 0 }}>
          <span className="help">Ajuste de {step} em {step} segundos</span>
          <div className="stepper" role="group" aria-label={`${label} personalizado`}>
            <button type="button" aria-label="Menos tempo" disabled={value - step < step} onClick={() => (sfx.toggle(false), onChange(skip(value, -step, presets)))}><Icon name="menos" /></button>
            <output className="num" style={{ fontSize: '1.4rem', minWidth: 74 }}>{seconds(value)}</output>
            <button type="button" aria-label="Mais tempo" disabled={value + step > max} onClick={() => (sfx.toggle(true), onChange(skip(value, step, presets)))}><Icon name="mais" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Pula valores que já são atalhos, para o ajuste fino não se fechar sozinho. */
const skip = (value: number, step: number, presets: number[]) => {
  let v = value + step;
  while (presets.includes(v)) v += step;
  return v;
};
