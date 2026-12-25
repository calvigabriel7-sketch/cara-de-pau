import { useMemo, useState } from 'react';
import { sfx } from '../../audio/sounds';
import { allCategories } from '../../content';
import { MODES } from '../../engine/modes';
import type { ModeId } from '../../engine/types';
import { startProblem, useMatch } from '../../store/match';
import { useNav } from '../../store/nav';
import { useRoster } from '../../store/roster';
import { useSettings } from '../../store/settings';
import { useWords } from '../../store/words';
import { ModeArt } from '../art/ModeArt';
import { Btn, IconBtn, Sheet } from '../components/basics';
import { Icon } from '../components/Icon';
import { Options } from '../components/Options';

/** Modos cujo conteúdo sai das categorias de palavras. */
const USES_WORDS: ModeId[] = ['classico', 'pista', 'invisivel', 'misturadas', 'misterioso', 'faccoes', 'caos', 'roleta'];

export function Rules({ mode }: { mode: ModeId }) {
  const m = MODES[mode];
  return (
    <>
      <ol className="steps">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p><b>Vitória.</b> {m.win}</p>
      <p><b>Pontos.</b> {m.score}</p>
      <p className="muted">De {m.min} a {m.max} pessoas, cerca de {m.minutes[0]} a {m.minutes[1]} minutos.</p>
    </>
  );
}

export function ModeDetail({ mode }: { mode: ModeId }) {
  const m = MODES[mode];
  const { go, back } = useNav();
  const players = useRoster((s) => s.players.length);
  const settings = useSettings();
  const custom = useWords((s) => s.categories);
  const [rules, setRules] = useState(false);
  const fav = settings.favorites.includes(mode);
  // Recalcula quando as escolhas mudam: a mensagem acompanha a tela.
  const problem = useMemo(() => startProblem(mode, players), [mode, players, settings.shared, settings.perMode, settings.categories, settings.adult, custom]);
  const cats = allCategories(custom).filter((c) => settings.categories.includes(c.id) && (settings.adult || !c.adult));

  const start = () => {
    sfx.start();
    useMatch.getState().start(mode);
    go({ name: 'partida' });
  };

  return (
    <div className="screen">
      <main className="body" style={{ padding: 0 }}>
        <header className={`mode-head p-${m.paper}`}>
          <IconBtn icon="voltar" label="Voltar" onClick={back} />
          <IconBtn className="fav" icon={fav ? 'estrela' : 'estrelaVazia'} label={fav ? 'Tirar dos favoritos' : 'Favoritar'} aria-pressed={fav} onClick={() => settings.toggleFavorite(mode)} />
          <ModeArt mode={mode} />
          <div>
            <h1>{m.name}</h1>
            <p>{m.tagline}</p>
          </div>
        </header>
        <div className="stack lg" style={{ padding: '20px var(--pad) 28px' }}>
          <section className="section">
            <ol className="steps">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <button type="button" className="link" onClick={() => (sfx.tap(), setRules(true))}>Ver regras completas</button>
          </section>
          <section className="section">
            <h2>Do seu jeito</h2>
            {USES_WORDS.includes(mode) && (
              <button type="button" className="item" style={{ borderTop: '2px solid var(--bg-3)', borderBottom: 0 }} onClick={() => (sfx.tap(), go({ name: 'categorias' }))}>
                <span>
                  <b>Categorias</b>
                  <span className="s">{cats.length === 0 ? 'Nenhuma escolhida' : cats.length <= 3 ? cats.map((c) => c.name).join(', ') : `${cats.length} categorias, ${cats.reduce((n, c) => n + c.count, 0)} palavras`}</span>
                </span>
                <Icon name="seta" className="chev" />
              </button>
            )}
            <Options mode={mode} players={Math.max(players, m.min)} />
          </section>
        </div>
      </main>
      <footer className="foot">
        {problem && <p className="warn" role="alert">{problem}</p>}
        {problem && players < m.min ? <Btn onClick={() => go({ name: 'jogadores' })}>Chamar mais gente</Btn> : <Btn paper={m.paper} disabled={problem !== null} quiet onClick={start}>{mode === 'roleta' ? 'Girar a roleta' : mode === 'caos' ? 'Soltar o caos' : 'Começar'}</Btn>}
      </footer>
      {rules && <Sheet title={m.name} onClose={() => setRules(false)}><Rules mode={mode} /></Sheet>}
    </div>
  );
}
