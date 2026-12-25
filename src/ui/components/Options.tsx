import { useState } from 'react';
import { OPTIONS, visibleOptions } from '../../engine/options';
import { mixedCounts } from '../../engine/modes/misturadas';
import { impostorCount } from '../../engine/modes/shared';
import type { MatchOptions, ModeId, OptionKey } from '../../engine/types';
import { useOptions, useSettings } from '../../store/settings';
import { sfx } from '../../audio/sounds';
import { Choice, Stepper, Switch } from './basics';
import { Icon } from './Icon';

const seconds = (s: number) => (s === 0 ? 'Sem tempo' : s < 60 ? `${s} s` : s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

export function Options({ mode, players }: { mode: ModeId; players: number }) {
  const options = useOptions(mode);
  const [more, setMore] = useState(false);
  const keys = visibleOptions(mode, options, players);
  const basic = keys.filter((k) => !OPTIONS[k].advanced);
  const extra = keys.filter((k) => OPTIONS[k].advanced);
  return (
    <div className="opts">
      {basic.map((k) => <Option key={k} k={k} mode={mode} options={options} players={players} />)}
      {extra.length > 0 && (
        <button type="button" className="more" aria-expanded={more} onClick={() => (sfx.tap(), setMore(!more))}>
          Mais regras <Icon name="baixo" />
        </button>
      )}
      {more && extra.map((k) => <Option key={k} k={k} mode={mode} options={options} players={players} />)}
    </div>
  );
}

function Option({ k, mode, options, players }: { k: OptionKey; mode: ModeId; options: MatchOptions; players: number }) {
  const setOption = useSettings((s) => s.setOption);
  const meta = OPTIONS[k];
  const set = (v: unknown) => setOption(mode, k, v as never);
  const c = meta.control;
  const label = (
    <div>
      <div className="lbl">{meta.label}</div>
      {meta.help && <div className="help">{meta.help}</div>}
    </div>
  );

  if (c.type === 'toggle')
    return <div className="opt inline">{label}<Switch on={options[k] as boolean} label={meta.label} onChange={set} /></div>;

  if (c.type === 'stepper') {
    let value = options[k] as number;
    if (k === 'impostors') value = impostorCount(players, options);
    // Mostra o que vai valer de fato com esse grupo, não o que ficou salvo de outro.
    if (k === 'infiltrators' || k === 'bluffers') value = mixedCounts(players, options)[k];
    const max = k === 'infiltrators' || k === 'bluffers' ? c.max({ ...options, ...mixedCounts(players, options) }, players) : c.max(options, players);
    const auto = c.auto?.(players);
    const other = k === 'infiltrators' ? options.bluffers : k === 'bluffers' ? options.infiltrators : 1;
    return (
      <div className="opt inline">
        <div>
          <div className="lbl">{meta.label}</div>
          {auto !== undefined ? (
            <div className="help">{value === auto ? `Recomendado para ${players} pessoas` : `O recomendado é ${auto}`}</div>
          ) : meta.help && <div className="help">{meta.help}</div>}
        </div>
        <Stepper value={value} min={other === 0 ? Math.max(1, c.min) : c.min} max={max} label={meta.label} onChange={set} />
      </div>
    );
  }

  if (c.type === 'duration') return <Duration label={meta.label} value={options[k] as number} presets={c.presets} max={c.max} onChange={set} />;

  if (c.type === 'multi') {
    const value = options[k] as string[];
    return (
      <div className="opt">
        {label}
        <div className="choice" role="group" aria-label={meta.label}>
          {c.choices.map(([v, text]) => (
            <button
              key={v} type="button" className="pick" aria-pressed={value.includes(v)}
              onClick={() => {
                const next = value.includes(v) ? value.filter((x) => x !== v) : [...value, v];
                // Sempre fica pelo menos um marcado.
                if (next.length) {
                  sfx.toggle(next.length > value.length);
                  set(next);
                }
              }}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <div className="opt">{label}<Choice value={options[k] as string | number} choices={c.choices as [string | number, string][]} label={meta.label} onChange={set} /></div>;
}

function Duration({ label, value, presets, max, onChange }: { label: string; value: number; presets: number[]; max: number; onChange: (n: number) => void }) {
  const custom = !presets.includes(value);
  const step = max > 600 ? 30 : 5;
  const list = presets.map((p): [number, string] => [p, seconds(p)]);
  return (
    <div className="opt">
      <div className="lbl">{label}</div>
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
