import { listing } from '../../games/catalog';
import { familyOf } from '../../games/families';
import type { PlayId } from '../../games/types';
import { useNav } from '../../store/nav';
import { useRoster } from '../../store/roster';
import { useSettings } from '../../store/settings';
import { PlayArt, Seal } from '../art/PlayArt';
import { Btn, IconBtn } from '../components/basics';
import { Icon } from '../components/Icon';

/** Ficha do jogo: o que é, como se joga e quantos precisa. Não pede ninguém cadastrado. */
export function GameDetail({ mode }: { mode: PlayId }) {
  const m = listing(mode);
  const family = familyOf(mode);
  const { go, back } = useNav();
  const players = useRoster((s) => s.players.length);
  const { favorites, toggleFavorite } = useSettings();
  const fav = favorites.includes(mode);
  const missing = m.min - players;

  return (
    <div className="screen">
      <main className="body" style={{ padding: 0 }}>
        <header className={`mode-head fam-${family.id} p-${m.paper}`}>
          <IconBtn icon="voltar" label="Voltar" onClick={back} />
          <IconBtn className="fav" icon={fav ? 'estrela' : 'estrelaVazia'} label={fav ? 'Tirar dos favoritos' : 'Favoritar'} aria-pressed={fav} onClick={() => toggleFavorite(mode)} />
          <PlayArt id={mode} />
          <div>
            <h1>{m.name}</h1>
            <p>{m.tagline}</p>
          </div>
        </header>
        <ul className="specs">
          <li><Seal family={family.id} />{family.name}</li>
          <li><Icon name="pessoas" />{m.min} a {m.max} pessoas</li>
          <li><Icon name="relogio" />{m.minutes[0]} a {m.minutes[1]} min</li>
        </ul>
        <div className="stack lg" style={{ padding: '8px var(--pad) 28px' }}>
          <section className="section"><h2>Como se joga</h2><ol className="steps">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol></section>
          <section className="section"><h2>Quem vence</h2><p>{m.win}</p></section>
          <section className="section"><h2>Pontos</h2><p>{m.score}</p></section>
        </div>
      </main>
      <footer className="foot">
        {players > 0 && missing > 0 && <p className="muted center">Precisa de {m.min}. {missing === 1 ? 'Falta 1 pessoa' : `Faltam ${missing} pessoas`}.</p>}
        <Btn size="big" paper={m.paper} onClick={() => go(missing > 0 ? { name: 'jogadores', next: mode } : { name: 'preparar', mode })}>Jogar</Btn>
      </footer>
    </div>
  );
}
