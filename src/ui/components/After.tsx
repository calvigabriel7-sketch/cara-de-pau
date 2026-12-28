import { sfx } from '../../audio/sounds';
import { ranking } from '../../engine/stats';
import type { PlayId } from '../../games/types';
import { chosenVariant } from '../../store/settings';
import { useNav } from '../../store/nav';
import { useRecords } from '../../store/records';
import { Face } from '../art/Face';
import { Btn } from './basics';

/** O que fazer depois de uma partida: repetir, mexer nas regras ou ir para outro jogo com a mesma turma. */
export function AfterFoot({ id, onAgain }: { id: PlayId; onAgain: () => void }) {
  const { reset, home } = useNav();
  return (
    <>
      <Btn size="big" quiet onClick={() => (sfx.start(), onAgain())}>Jogar novamente</Btn>
      <div className={chosenVariant(id) ? 'row three' : 'row'}>
        {chosenVariant(id) && <Btn kind="line" size="slim" aria-label="Trocar modalidade" onClick={() => reset({ name: 'modo', mode: id })}>Modalidade</Btn>}
        <Btn kind="line" size="slim" onClick={() => reset({ name: 'preparar', mode: id })}>{chosenVariant(id) ? 'Regras' : 'Mudar regras'}</Btn>
        <Btn kind="line" size="slim" onClick={home}>Outro jogo</Btn>
      </div>
    </>
  );
}

/** Situação do campeonato, ou da sessão quando não há um. */
export function BoardNote({ scored = true }: { scored?: boolean }) {
  const { cup, pastCups, session } = useRecords();
  // O campeonato que acabou de fechar é o que terminou junto com esta partida.
  const closed = !cup && pastCups[0]?.endedAt && pastCups[0].endedAt > Date.now() - 60_000 ? pastCups[0] : null;
  const board = cup ?? closed;
  if (board) {
    const top = ranking(board.points).slice(0, 3);
    return (
      <section className={`cup-note ${closed ? 'over' : ''}`}>
        <h2>{closed ? `${board.name}: acabou` : board.name}</h2>
        <p>{closed ? 'O pódio final do campeonato:' : board.goal ? `Partida ${board.matches} de ${board.goal}` : `${board.matches} ${board.matches === 1 ? 'partida' : 'partidas'} até aqui`}</p>
        <ol>{top.map((r) => <li key={r.id}><Face id={r.avatar} /><b>{r.name}</b><span className="num">{r.points}</span></li>)}</ol>
      </section>
    );
  }
  if (!session || !scored) return null;
  return <p className="muted">{session.matches} {session.matches === 1 ? 'partida jogada' : 'partidas jogadas'} nesta sessão. O placar está no troféu.</p>;
}
