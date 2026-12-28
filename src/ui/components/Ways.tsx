import { sfx } from '../../audio/sounds';
import type { Variant } from '../../games/types';
import { WayArt } from '../art/PlayArt';

/** Modalidades de um jogo, uma embaixo da outra. */
export function Ways({ list, value, onPick }: { list: Variant[]; value?: string; onPick: (id: string) => void }) {
  return (
    <ul className="ways">
      {list.map((v) => (
        <li key={v.id}>
          <button type="button" className={`way p-${v.paper}`} {...(value !== undefined && { 'aria-pressed': value === v.id })} onClick={() => (sfx.page(), onPick(v.id))}>
            <WayArt id={v.id} />
            <span><b>{v.name}</b><span>{v.tagline}</span><small>{v.min}+ pessoas, {v.minutes[0]} a {v.minutes[1]} min</small></span>
          </button>
        </li>
      ))}
    </ul>
  );
}
