import { useState } from 'react';
import { buzz, sfx } from '../../audio/sounds';
import { APP } from '../../config/app';
import { MODES } from '../../engine/modes';
import { applyUpdate, askInstall, isIos, usePwa } from '../../pwa/pwa';
import { startProblem, useMatch } from '../../store/match';
import { useNav } from '../../store/nav';
import { useRoster } from '../../store/roster';
import { useSettings } from '../../store/settings';
import { Liar } from '../art/Liar';
import { Btn, Confirm, IconBtn } from '../components/basics';
import { Icon } from '../components/Icon';
import { toast } from '../components/toast';

export function UpdateNotice() {
  const { updateReady, updating } = usePwa();
  if (!updateReady) return null;
  return (
    <div className="notice p-verde">
      <div>
        <b>Versão nova pronta</b>
        <p>Já foi baixada. Seus dados continuam aqui.</p>
      </div>
      <button type="button" className="go" disabled={updating} onClick={() => void applyUpdate()}>{updating ? 'Trocando…' : 'Atualizar'}</button>
    </div>
  );
}

function OfflineNote() {
  const offline = usePwa((s) => s.offline);
  if (offline === 'pronto') return <p className="offline-note"><Icon name="certo" /> Pronto para jogar sem internet</p>;
  if (offline === 'baixando') return <p className="offline-note">Guardando o jogo no aparelho…</p>;
  return <p className="offline-note" />;
}

export function Home() {
  const { go } = useNav();
  const match = useMatch((s) => s.match);
  const players = useRoster((s) => s.players.length);
  const { lastMode, theme, set } = useSettings();
  const { installed, installPrompt } = usePwa();
  const [nose, setNose] = useState(0.55);
  const [ask, setAsk] = useState<null | (() => void)>(null);
  const running = match && match.stage !== 'resultado' ? match : null;
  const canInstall = !installed && (installPrompt !== null || isIos() || import.meta.env.DEV);

  /** Começar outra partida descarta a que está aberta: só com confirmação. */
  const guard = (fn: () => void) => (running ? setAsk(() => fn) : fn());

  const quick = () => {
    if (!lastMode) return;
    const problem = startProblem(lastMode, players);
    if (problem) return toast(problem);
    sfx.start();
    useMatch.getState().start(lastMode);
    go({ name: 'partida' });
  };

  return (
    <div className="screen home">
      <div className="top">
        <IconBtn icon={theme === 'noite' ? 'sol' : 'lua'} label={theme === 'noite' ? 'Usar tema claro, para o sol' : 'Usar tema escuro'} onClick={() => set({ theme: theme === 'noite' ? 'sol' : 'noite' })} />
        <IconBtn icon="ajustes" label="Ajustes" onClick={() => go({ name: 'ajustes' })} />
      </div>

      <div className="hero">
        <div className="behind-hero" />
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
        <h1 className="logo" aria-label={APP.name}><Logo name={APP.name} /></h1>
        <p className="tag">{APP.tagline}</p>
      </div>

      <div className="foot">
        <UpdateNotice />
        {running && (
          <div className="notice p-laranja">
            <div>
              <b>Partida aberta</b>
              <p>{MODES[running.modeId].name}, {running.seats.length} pessoas</p>
            </div>
            <button type="button" className="go" onClick={() => go({ name: 'partida' })}>Continuar</button>
          </div>
        )}
        <Btn size="big" onClick={() => guard(() => go({ name: players >= 3 && lastMode ? 'modos' : 'jogadores' }))}>Jogar</Btn>
        {lastMode && players >= 3 && (
          <Btn kind="line" onClick={() => guard(quick)}>
            Partida rápida
            <small>{MODES[lastMode].name}, {players} pessoas</small>
          </Btn>
        )}
        <nav aria-label="Atalhos">
          <button type="button" onClick={() => (sfx.tap(), go({ name: 'placar' }))}><Icon name="trofeu" />Placar</button>
          <button type="button" onClick={() => (sfx.tap(), go({ name: 'categorias' }))}><Icon name="folhetos" />Palavras</button>
          {canInstall ? (
            <button type="button" onClick={() => (sfx.tap(), installPrompt ? void askInstall() : go({ name: 'instalar' }))}><Icon name="baixar" />Instalar</button>
          ) : (
            <button type="button" onClick={() => (sfx.tap(), guard(() => go({ name: 'jogadores' })))}><Icon name="celular" />Turma</button>
          )}
        </nav>
        <OfflineNote />
      </div>

      {ask && (
        <Confirm
          title="Largar a partida aberta?" text="Os papéis já sorteados serão descartados. Pontos e grupos ficam guardados."
          yes="Largar e começar outra" no="Voltar" onClose={() => setAsk(null)}
          onYes={() => {
            useMatch.getState().quit();
            setAsk(null);
            ask();
          }}
        />
      )}
    </div>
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
