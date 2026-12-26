import type { ReactNode } from 'react';
import { sfx } from '../../audio/sounds';
import type { Id, Player } from '../../engine/types';
import { Face } from '../art/Face';

/** Grade de rostos para escolher uma ou mais pessoas. */
export function PeoplePicker({ people, selected, onToggle, single = true, ranked = false, label, extra }: { people: Player[]; selected: string[]; onToggle: (id: Id) => void; single?: boolean; ranked?: boolean; label: string; extra?: ReactNode }) {
  return (
    <div role={single ? 'radiogroup' : 'group'} aria-label={label}>
      {extra}
      <div className={`crowd ${people.length <= 4 ? 'few' : ''}`}>
        {people.map((p) => {
          const on = selected.includes(p.id);
          return (
            <button
              key={p.id} type="button"
              {...(single ? { role: 'radio', 'aria-checked': on } : { 'aria-pressed': on })}
              onClick={() => {
                sfx.tap();
                onToggle(p.id);
              }}
            >
              <Face id={p.avatar} />
              <b>{p.name}</b>
              {ranked && on && <i className="pos num">{selected.indexOf(p.id) + 1}º</i>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Tela neutra entre uma pessoa e outra, usada na votação e no desenho. */
export const Gate = ({ player, text }: { player: Player; text: string }) => (
  <div className="gate">
    <p className="muted">Passe o celular para</p>
    <Face id={player.avatar} />
    <h2>{player.name}</h2>
    <p>{text}</p>
  </div>
);
