import { Component, useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { buzz, sfx } from '../../audio/sounds';
import { gameModule, listing, loadGame } from '../../games/catalog';
import { familyOf } from '../../games/families';
import type { AnyModule, GameState } from '../../games/types';
import { keepAwake } from '../../pwa/wakelock';
import { gameProblem, useGame } from '../../store/game';
import { guardBack, useNav } from '../../store/nav';
import { useRoster } from '../../store/roster';
import { useSettings } from '../../store/settings';
import { Face } from '../art/Face';
import { PlayArt } from '../art/PlayArt';
import { AfterFoot, BoardNote } from '../components/After';
import { Btn, IconBtn, Screen, Sheet } from '../components/basics';
import { Flags } from '../components/Flags';
import { toast } from '../components/toast';
import { ExitContext } from '../match/shared';
import { UpdateNotice } from '../components/Notices';

/** Um defeito em um jogo fica nele: o resto do app continua de pé, e dá para tentar de novo ou sair. */
class Fence extends Component<{ children: ReactNode; onQuit: () => void }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <Screen title="Opa" onBack={null} foot={<><Btn onClick={() => this.setState({ broken: false })}>Tentar de novo</Btn><Btn kind="line" onClick={this.props.onQuit}>Encerrar este jogo</Btn></>}>
        <p>Este jogo travou. Os outros, os placares e a turma continuam inteiros.</p>
      </Screen>
    );
  }
}

export function GameScreen() {
  const game = useGame((s) => s.game);
  const { home, back } = useNav();
  const [leaving, setLeaving] = useState(false);
  const over = !game || game.outcome !== null;
  const quit = () => {
    setLeaving(false);
    home();
    useGame.getState().quit();
  };

  useEffect(keepAwake, []);
  useEffect(() => {
    if (over) return;
    return guardBack(() => (setLeaving(true), true));
  }, [over]);
  useEffect(() => {
    if (!game) back();
  }, [game, back]);
  if (!game) return null;

  return (
    <ExitContext.Provider value={() => setLeaving(true)}>
      <Fence onQuit={quit}><Running game={game} /></Fence>
      {leaving && !over && (
        <Sheet title="Parar a partida?" onClose={() => setLeaving(false)}>
          <p>Dá para voltar ao início e continuar depois, ou encerrar de vez. Encerrada antes do fim, ela não conta no placar.</p>
          <Btn onClick={() => setLeaving(false)}>Continuar jogando</Btn>
          <Btn kind="line" onClick={() => (setLeaving(false), home())}>Pausar e ir ao início</Btn>
          <Btn kind="danger" onClick={quit}>Encerrar a partida</Btn>
        </Sheet>
      )}
    </ExitContext.Provider>
  );
}

function Running({ game }: { game: GameState }) {
  const [mod, setMod] = useState<AnyModule | null>(gameModule(game.game) ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!mod && !failed) loadGame(game.game).then(setMod, () => setFailed(true));
  }, [mod, failed, game.game]);

  if (failed)
    return (
      <Screen title={listing(game.game).name} onBack={null} foot={<Btn onClick={() => setFailed(false)}>Tentar de novo</Btn>}>
        <p>Não deu para abrir este jogo agora. Se for a primeira vez, conecte à internet por um instante.</p>
      </Screen>
    );
  if (!mod) return null;
  if (game.outcome) return <Result game={game} mod={mod} />;
  return (
    <motion.div key={`${game.id}-${game.stage}`} className="screen" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
      <mod.View game={game} play={useGame.getState().play} />
    </motion.div>
  );
}

const LOOK = { vitoria: 'amarelo', queda: 'vermelho', festa: 'lilas' } as const;

function Result({ game, mod }: { game: GameState; mod: AnyModule }) {
  const o = game.outcome!;
  const motionOn = useSettings((s) => s.motion);
  const players = useRoster((s) => s.players.length);
  const scored = Object.values(o.points).some((n) => n > 0);
  const party = o.tone !== 'queda';
  const variant = (game.options as { mode?: string }).mode;

  useEffect(() => {
    (party ? sfx.win : sfx.lose)();
    buzz(party ? [60, 50, 60, 50, 140] : [220]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const again = () => {
    const problem = gameProblem(game.game, players);
    if (problem) return toast(problem);
    useGame.getState().start(game.game);
  };

  return (
    <div className={`fam fam-${familyOf(game.game).id} screen`}>
      <Screen
        title={listing(game.game, variant).name} onBack={null}
        side={<IconBtn icon="trofeu" label="Placar" onClick={() => useNav.getState().go({ name: 'placar' })} />}
        foot={<AfterFoot id={game.game} onAgain={again} />}
      >
        <div className="stack lg">
          <motion.section className={`final p-${LOOK[o.tone]}`} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
            {o.winners.length > 0 && o.winners.length <= 4
              ? <div className="crowned">{o.winners.map((id) => <Face key={id} id={game.players.find((p) => p.id === id)!.avatar} />)}</div>
              : <PlayArt id={game.game} />}
            <h2>{o.title}</h2>
            <p>{o.reason}</p>
          </motion.section>
          {o.ranking.length > 1 && mod.Podium && <mod.Podium game={game} />}
          {o.highlights.length > 0 && <ul className="facts">{o.highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
          {o.ranking.length > 1 && !mod.Podium && (
            <ul className="rank" aria-label="Colocação">
              {o.ranking.flatMap((ids, i) => ids.map((id) => {
                const p = game.players.find((x) => x.id === id)!;
                const place = o.ranking.slice(0, i).reduce((n, g) => n + g.length, 1);
                return <li key={id} className={i === 0 ? 'first' : ''}><span className="pl num">{place}</span><Face id={p.avatar} /><span className="nm">{p.name}</span><span className="pt num">{scored ? (o.points[id] ?? 0) : ''}</span></li>;
              }))}
            </ul>
          )}
          {mod.Recap && <mod.Recap game={game} />}
          <BoardNote />
          <UpdateNotice />
        </div>
      </Screen>
      {party && motionOn && <Flags />}
    </div>
  );
}
