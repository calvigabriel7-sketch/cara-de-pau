import { Announce, Bet, Bracket, RunOver, Teams } from './ui/Before';
import { Answered, Asking } from './ui/Question';
import type { P } from './ui/parts';

/** Cada etapa em uma tela. A chave refaz a tela quando a pergunta ou quem responde muda. */
export function View({ game, play }: P) {
  const q = game.q;
  switch (game.stage) {
    case 'times': return <Teams game={game} play={play} />;
    case 'chave': return <Bracket key={`${game.used.length}`} game={game} play={play} />;
    case 'vez': return <Announce key={`${game.round}-${game.turn}`} game={game} play={play} />;
    case 'aposta': return <Bet key={`${game.round}-${game.turn}`} game={game} play={play} />;
    // No relâmpago a tela é uma só do começo ao fim da vez: nada recomeça entre uma pergunta e outra.
    case 'pergunta': return <Asking key={game.mode === 'relampago' ? `vez-${game.turn}` : `${q!.id}-${q!.by}`} game={game} play={play} />;
    case 'volta': return <RunOver game={game} play={play} />;
    default: return <Answered key={`${q!.id}-${q!.by}`} game={game} play={play} />;
  }
}
