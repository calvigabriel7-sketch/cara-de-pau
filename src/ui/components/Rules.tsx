import { listing } from '../../games/catalog';
import type { PlayId } from '../../games/types';

export function Rules({ id }: { id: PlayId }) {
  const m = listing(id);
  return (
    <>
      <ol className="steps">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p><b>Vitória.</b> {m.win}</p>
      <p><b>Pontos.</b> {m.score}</p>
      <p className="muted">De {m.min} a {m.max} pessoas, cerca de {m.minutes[0]} a {m.minutes[1]} minutos.</p>
    </>
  );
}
