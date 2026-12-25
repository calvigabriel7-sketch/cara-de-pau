import { useMemo } from 'react';
import { sfx } from '../../audio/sounds';
import { MODE_GROUPS, MODE_IDS, MODES } from '../../engine/modes';
import { deviceRng, pick } from '../../engine/rng';
import type { ModeId } from '../../engine/types';
import { startProblem } from '../../store/match';
import { useNav } from '../../store/nav';
import { useRoster } from '../../store/roster';
import { useSettings } from '../../store/settings';
import { ModeArt } from '../art/ModeArt';
import { IconBtn } from '../components/basics';
import { Icon } from '../components/Icon';
import { toast } from '../components/toast';

export function Modes() {
  const { go, back } = useNav();
  const players = useRoster((s) => s.players.length);
  const { favorites, recentModes } = useSettings();
  const rows = useMemo(() => {
    const top: { id: string; name: string; modes: ModeId[] }[] = [];
    if (favorites.length) top.push({ id: 'fav', name: 'Favoritos', modes: favorites });
    const recent = recentModes.filter((m) => !favorites.includes(m));
    if (recent.length) top.push({ id: 'rec', name: 'Jogados há pouco', modes: recent });
    return [...top, ...MODE_GROUPS];
  }, [favorites, recentModes]);

  const draw = () => {
    const ok = MODE_IDS.filter((m) => m !== 'roleta' && m !== recentModes[0] && startProblem(m, players) === null);
    if (!ok.length) return toast('Nenhum modo serve para esse grupo e essas categorias.');
    sfx.start();
    go({ name: 'modo', mode: pick(deviceRng, ok) });
  };

  return (
    <div className="screen">
      <header className="bar">
        <IconBtn icon="voltar" label="Voltar" onClick={back} />
        <h1>Escolha o jogo</h1>
        <button type="button" className="icon-btn" aria-label="Sortear um modo" onClick={draw}><Icon name="dado" /></button>
      </header>
      <main className="body" style={{ padding: '0 0 calc(24px + var(--safe-b))' }}>
        <button type="button" className="link" style={{ margin: '0 var(--pad)' }} onClick={() => (sfx.tap(), go({ name: 'jogadores' }))}>{players} pessoas na roda. Mudar</button>
        {rows.map((g) => (
          <section key={g.id} className="rail" aria-label={g.name}>
            <h2 className="rail-title">{g.name}</h2>
            <div className="rail">
              <svg className="cord" viewBox="0 0 400 22" preserveAspectRatio="none" aria-hidden="true"><path d="M0 3 Q100 17 200 11 T400 5" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
              <ul>{g.modes.map((id) => <li key={id}><Booklet id={id} players={players} favorite={favorites.includes(id)} onOpen={() => (sfx.page(), go({ name: 'modo', mode: id }))} /></li>)}</ul>
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

function Booklet({ id, players, favorite, onOpen }: { id: ModeId; players: number; favorite: boolean; onOpen: () => void }) {
  const m = MODES[id];
  const fits = players >= m.min && players <= m.max;
  return (
    <button type="button" className={`booklet p-${m.paper}`} aria-disabled={!fits} onClick={onOpen} aria-label={`${m.name}. ${m.tagline} A partir de ${m.min} pessoas, ${m.minutes[0]} a ${m.minutes[1]} minutos.`}>
      <span className="peg" />
      {favorite && <span className="star"><Icon name="estrela" /></span>}
      <span className="sheet-face">
        <ModeArt mode={id} />
        <span>
          <h3>{m.name}</h3>
          <span className="meta" style={{ display: 'block' }}>{m.min}+ pessoas<br />{m.minutes[0]} a {m.minutes[1]} min</span>
        </span>
      </span>
    </button>
  );
}
