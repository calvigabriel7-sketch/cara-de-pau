import { useMemo, useState } from 'react';
import { buzz, sfx } from '../../audio/sounds';
import { APP } from '../../config/app';
import { deviceRng, pick } from '../../engine/rng';
import { listing } from '../../games/catalog';
import { FAMILIES, familyOf, PLAY_IDS } from '../../games/families';
import type { PlayId } from '../../games/types';
import { askInstall, isIos, usePwa } from '../../pwa/pwa';
import { useNav } from '../../store/nav';
import { useRoster } from '../../store/roster';
import { nowPlaying, useSettings } from '../../store/settings';
import { clearTable, startPlay, useOpenTable } from '../../store/table';
import { Liar } from '../art/Liar';
import { PlayArt, Seal } from '../art/PlayArt';
import { Confirm, IconBtn } from '../components/basics';
import { Icon } from '../components/Icon';
import { OfflineNote, UpdateNotice } from '../components/Notices';
import { toast } from '../components/toast';

/** Capa da coleção: todos os jogos à vista, sem pedir nada antes. */
export function Home() {
  const { go } = useNav();
  const open = useOpenTable();
  const players = useRoster((s) => s.players.length);
  const { lastMode, theme, set, favorites, recentModes, perMode } = useSettings();
  const { installed, installPrompt } = usePwa();
  const [nose, setNose] = useState(0.55);
  const [ask, setAsk] = useState(false);
  const canInstall = !installed && (installPrompt !== null || isIos() || import.meta.env.DEV);
  const ready = lastMode && nowPlaying(lastMode, perMode);
  const last = ready && players >= ready.min && players <= ready.max ? ready : null;
  const mine = useMemo(() => {
    const recent = recentModes.filter((m) => !favorites.includes(m));
    return [...(favorites.length ? [{ id: 'fav', name: 'Favoritos', games: favorites }] : []), ...(recent.length > 1 ? [{ id: 'rec', name: 'Jogados há pouco', games: recent }] : [])];
  }, [favorites, recentModes]);

  const view = (id: PlayId) => (sfx.page(), go({ name: 'modo', mode: id }));
  const quick = async () => {
    try {
      const route = await startPlay(last!.id);
      sfx.start();
      go(route);
    } catch (e) {
      toast((e as Error).message);
    }
  };
  /** Sorteia entre os que servem para a turma; sem turma, entre todos. */
  const draw = () => {
    const ok = PLAY_IDS.filter((id) => id !== 'roleta' && id !== lastMode && (players < 2 || (players >= listing(id).min && players <= listing(id).max)));
    sfx.start();
    go({ name: 'modo', mode: pick(deviceRng, ok) });
  };

  return (
    <div className="screen home">
      <main className="body shelf">
        <div className="top">
          <IconBtn icon={theme === 'noite' ? 'sol' : 'lua'} label={theme === 'noite' ? 'Usar tema claro, para o sol' : 'Usar tema escuro'} onClick={() => set({ theme: theme === 'noite' ? 'sol' : 'noite' })} />
          <button type="button" className="draw" onClick={draw}><Icon name="dado" />Sortear um jogo</button>
        </div>
        <header className="hero">
          <div className="behind-hero" />
          <h1 className="logo" aria-label={APP.name}><Logo name={APP.name} /></h1>
          <button
            type="button" className="liar-btn" aria-label="Fazer o nariz crescer"
            onClick={() => {
              setNose((n) => (n >= 1 ? 0.05 : Math.min(1, n + 0.24)));
              sfx.spin();
              buzz(10);
            }}
          >
            <Liar nose={nose} />
          </button>
          <p className="tag">{APP.tagline}</p>
        </header>

        <div className="notices">
          <UpdateNotice />
          {open && (
            <div className="notice p-laranja">
              <div><b>Partida aberta</b><p>{listing(open.id).name}, {open.players} pessoas</p></div>
              <button type="button" className="go" onClick={() => (sfx.tap(), go(open.route))}>Continuar</button>
            </div>
          )}
          {last && (
            <button type="button" className={`again p-${last.paper}`} aria-label={`Partida rápida: ${last.name}, ${players} pessoas`} onClick={() => (open ? setAsk(true) : void quick())}>
              <PlayArt id={last.id} />
              <span><small>Partida rápida</small><b>{last.name}</b><small>{players} pessoas, mesmas regras</small></span>
              <Icon name="tocar" />
            </button>
          )}
        </div>

        {mine.map((r) => <Rail key={r.id} name={r.name} games={r.games} favorites={favorites} onOpen={view} />)}
        {FAMILIES.map((f) => (
          <section key={f.id} className={`family fam fam-${f.id}`} aria-label={f.name}>
            <div className="fam-band"><Seal family={f.id} /><div><h2>{f.name}</h2><p>{f.line}</p></div></div>
            {f.games.length === 1 ? <Wide id={f.games[0]!} onOpen={view} /> : <Cord games={f.games} favorites={favorites} onOpen={view} />}
          </section>
        ))}
        <OfflineNote />
      </main>
      <nav className="tabs" aria-label="Atalhos">
        <button type="button" onClick={() => (sfx.tap(), go({ name: 'jogadores' }))}><Icon name="pessoas" />Turma</button>
        <button type="button" onClick={() => (sfx.tap(), go({ name: 'placar' }))}><Icon name="trofeu" />Placar</button>
        <button type="button" onClick={() => (sfx.tap(), go({ name: 'categorias' }))}><Icon name="folhetos" />Palavras</button>
        {canInstall && <button type="button" onClick={() => (sfx.tap(), installPrompt ? void askInstall() : go({ name: 'instalar' }))}><Icon name="baixar" />Instalar</button>}
        <button type="button" onClick={() => (sfx.tap(), go({ name: 'ajustes' }))}><Icon name="ajustes" />Ajustes</button>
      </nav>

      {ask && (
        <Confirm
          title="Largar a partida aberta?" text="O que já foi sorteado será descartado. Pontos e grupos ficam guardados."
          yes="Largar e começar outra" no="Voltar" onClose={() => setAsk(false)}
          onYes={() => {
            clearTable();
            setAsk(false);
            void quick();
          }}
        />
      )}
    </div>
  );
}

interface RowProps { games: PlayId[]; favorites: PlayId[]; onOpen: (id: PlayId) => void }

const Rail = ({ name, ...row }: RowProps & { name: string }) => <section className="family" aria-label={name}><h2 className="rail-title">{name}</h2><Cord {...row} /></section>;

const Cord = ({ games, favorites, onOpen }: RowProps) => (
  <div className="rail">
    <svg className="cord" viewBox="0 0 400 22" preserveAspectRatio="none" aria-hidden="true"><path d="M0 3 Q100 17 200 11 T400 5" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
    <ul>{games.map((id) => <li key={id}><Booklet id={id} favorite={favorites.includes(id)} onOpen={() => onOpen(id)} /></li>)}</ul>
  </div>
);

const spoken = (id: PlayId) => {
  const m = listing(id);
  return `${m.name}. ${m.tagline} A partir de ${m.min} pessoas, ${m.minutes[0]} a ${m.minutes[1]} minutos.`;
};

function Booklet({ id, favorite, onOpen }: { id: PlayId; favorite: boolean; onOpen: () => void }) {
  const m = listing(id);
  return (
    <button type="button" className={`booklet fam-${familyOf(id).id} p-${m.paper}`} onClick={onOpen} aria-label={spoken(id)}>
      <span className="peg" />
      {favorite && <span className="star"><Icon name="estrela" /></span>}
      <span className="sheet-face">
        <PlayArt id={id} />
        <span>
          <h3>{m.name}</h3>
          <span className="meta" style={{ display: 'block' }}>{m.min}+ pessoas<br />{m.minutes[0]} a {m.minutes[1]} min</span>
        </span>
      </span>
    </button>
  );
}

/** Família de um jogo só: cartaz deitado. */
function Wide({ id, onOpen }: { id: PlayId; onOpen: (id: PlayId) => void }) {
  const m = listing(id);
  return (
    <button type="button" className={`booklet wide p-${m.paper}`} onClick={() => onOpen(id)} aria-label={spoken(id)}>
      <PlayArt id={id} />
      <span><h3>{m.name}</h3><span className="tagline">{m.tagline}</span><span className="meta">{m.min}+ pessoas, {m.minutes[0]} a {m.minutes[1]} min</span></span>
    </button>
  );
}

/** Uma palavra por linha. As curtinhas ("de", "do") viram o detalhe girado ao lado da seguinte. */
function Logo({ name }: { name: string }) {
  const lines: { small: string; word: string }[] = [];
  let small = '';
  for (const word of name.split(' ')) {
    if (word.length <= 2 && !small) small = word;
    else {
      lines.push({ small, word });
      small = '';
    }
  }
  return <>{lines.map((l) => <span key={l.word}>{l.small && <i className="de">{l.small}</i>}{l.word}</span>)}</>;
}
