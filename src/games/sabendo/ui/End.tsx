/** Fim de jogo: pódio e os números de cada um. */
import { motion } from 'motion/react';
import { nameOf } from '../../engine-kit';
import { catName } from '../engine';
import { fightScore } from '../modes/duelo';
import { rate } from '../score';
import type { SabendoState, Side } from '../types';
import { hardest, pace, strongest } from '../verdict';
import { isTeams, Mark, nameOfSide, plural } from './parts';

/** Colocação por pessoa ou por time, com os empatados juntos. */
const tiersOf = (g: SabendoState): Side[][] => g.outcome!.ranking.map((ids) => g.sides.filter((s) => ids.includes(s.members[0]!)));

const unit = (g: SabendoState, n: number) => (g.mode === 'duelo' ? plural(n, 'duelo', 'duelos') : g.mode === 'sobrevivencia' ? plural(n, 'acerto', 'acertos') : plural(n, 'ponto', 'pontos'));

export function Podium({ game }: { game: SabendoState }) {
  const tiers = tiersOf(game);
  // Segundo, primeiro e terceiro, como no palco. Lugar com muita gente vai para a lista.
  const stage = tiers.slice(0, 3).map((t, i) => ({ t, i })).filter(({ t }) => t.length <= 2);
  const steps = [1, 0, 2].flatMap((i) => stage.filter((x) => x.i === i));
  const placeOf = (i: number) => tiers.slice(0, i).reduce((n, t) => n + t.length, 1);
  const rest = tiers.flatMap((t, i) => (steps.some((s) => s.i === i) ? [] : t.map((s) => ({ s, place: placeOf(i) }))));
  return (
    <section aria-label="Colocação">
      <ol className="podium">
        {steps.map(({ t, i }) => (
          <motion.li key={i} className={`s${i + 1}`} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12 * (2 - i), type: 'spring', stiffness: 260, damping: 20 }}>
            <div className="on">{t.map((s) => <span key={s.id}><Mark g={game} id={s.id} /><b>{s.name}</b></span>)}</div>
            <div className="step"><strong className="num">{placeOf(i)}</strong><small>{unit(game, game.score[t[0]!.id]!)}</small></div>
          </motion.li>
        ))}
      </ol>
      {rest.length > 0 && (
        <ul className="rank">
          {rest.map(({ s, place }) => <li key={s.id}><span className="pl num">{place}</span><Mark g={game} id={s.id} /><span className="nm">{s.name}</span><span className="pt num">{game.score[s.id]}</span></li>)}
        </ul>
      )}
    </section>
  );
}

export function Recap({ game }: { game: SabendoState }) {
  const order = tiersOf(game).flat();
  const sides = order.length ? order : game.sides;
  const hard = hardest(game);
  return (
    <>
      <section className="section">
        <h2>Quem sabe o quê</h2>
        <table className="scores">
          <thead><tr><th scope="col">{isTeams(game) ? 'Time' : 'Pessoa'}</th><th scope="col">Certas</th><th scope="col">Acerto</th><th scope="col">Tempo</th></tr></thead>
          <tbody>
            {sides.map((s) => {
              const t = game.tally[s.id]!;
              const best = strongest(game, s.id);
              return (
                <tr key={s.id}>
                  <th scope="row">{s.name}<small>{isTeams(game) ? s.members.map((id) => nameOf(game, id)).join(', ') : best ? `Melhor em ${catName(game, best.cat)}` : ''}</small></th>
                  <td className="num">{t.right} de {t.asked}</td><td className="num">{t.asked ? `${rate(t)}%` : '-'}</td><td className="num">{pace(game, s.id) ?? '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {game.bracket && game.order.length > 2 && (
        <section className="section">
          <h2>Duelos</h2>
          <ul>
            {game.bracket.phases.flatMap((p, k) => p.map((f, i) => {
              const [x, y] = fightScore(f);
              return <li key={`${k}-${i}`} className="item"><span><b>{nameOfSide(game, f.a)} {x} x {y} {nameOfSide(game, f.b)}</b><span className="s">{game.bracket!.names[k]}</span></span><span className="s">{f.winner && nameOfSide(game, f.winner)}</span></li>;
            }))}
          </ul>
        </section>
      )}
      {hard.length > 0 && (
        <section className="section">
          <h2>Ninguém acertou</h2>
          <ul>{hard.map((m) => <li key={m.text} className="item"><span><b>{m.text}</b><span className="s">{m.answer}</span></span></li>)}</ul>
        </section>
      )}
    </>
  );
}
