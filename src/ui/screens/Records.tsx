import { useState } from 'react';
import { quizRate, ranking, trophies, type PlayerStats } from '../../engine/stats';
import { GAMES, listing } from '../../games/catalog';
import type { PlayId } from '../../games/types';
import { useRecords, type Session } from '../../store/records';
import { Face } from '../art/Face';
import { Btn, Choice, Confirm, Screen, Sheet, Stepper, Switch } from '../components/basics';

type Tab = 'sessao' | 'copa' | 'geral' | 'turmas' | 'historico';
const matches = (n: number) => `${n} ${n === 1 ? 'partida' : 'partidas'}`;
const day = (at: number) => new Date(at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/** Jogo em que a pessoa mais venceu, ou o que mais jogou. */
function best(by: Partial<Record<PlayId, { played: number; won: number }>> | undefined): string {
  const top = Object.entries(by ?? {}).sort((a, b) => b[1].won - a[1].won || b[1].played - a[1].played)[0];
  return top ? ` ${top[1].won ? 'Melhor em' : 'Joga mais'} ${listing(top[0] as PlayId).name}.` : '';
}

/** Como a pessoa vai nas perguntas: acerto geral e a categoria em que mais acerta. */
function knows(s: PlayerStats): string {
  const rate = quizRate(s);
  if (rate === null) return '';
  const top = Object.entries(s.quiz!.cats).flatMap(([id, [asked, right]]) => {
    const name = GAMES.sabendo.packs!.find((p) => p.id === id)?.name;
    return name && asked >= 3 && right * 2 > asked ? [{ name, share: right / asked, right }] : [];
  }).sort((a, b) => b.share - a.share || b.right - a.right)[0];
  return ` Acerta ${rate}% das perguntas${top ? `, mais em ${top.name}` : ''}.`;
}

export function Records() {
  const { session, stats, history, cup, pastCups, crews, resetSession, resetStats, endCup } = useRecords();
  const [tab, setTab] = useState<Tab>(cup ? 'copa' : 'sessao');
  const [ask, setAsk] = useState<null | 'sessao' | 'tudo' | 'copa'>(null);
  const [creating, setCreating] = useState(false);
  const people = Object.values(stats).sort((a, b) => b.wins - a.wins || b.points - a.points || b.matches - a.matches);
  const groups = Object.values(crews).sort((a, b) => b.lastAt - a.lastAt);

  return (
    <Screen title="Placar">
      <div className="stack">
        <Choice<Tab> label="Ver" value={tab} choices={[['sessao', 'Sessão'], ['copa', 'Campeonato'], ['geral', 'Geral'], ['turmas', 'Turmas'], ['historico', 'Histórico']]} onChange={setTab} />

        {tab === 'sessao' && (session ? (
          <>
            <p className="muted">{matches(session.matches)} nesta sessão, somando todos os jogos.</p>
            <Board board={session} />
            <Btn kind="line" size="slim" onClick={() => setAsk('sessao')}>Zerar e começar outra</Btn>
          </>
        ) : <Empty text="O placar começa sozinho na primeira partida." />)}

        {tab === 'copa' && (
          <>
            {cup ? (
              <section className="stack">
                <h2 className="cup-title">{cup.name}</h2>
                <p className="muted">{cup.goal ? `Partida ${cup.matches} de ${cup.goal}.` : `${matches(cup.matches)} até aqui.`} Vale qualquer jogo.</p>
                {cup.matches > 0 ? <Board board={cup} /> : <p>A próxima partida já conta.</p>}
                <Btn kind="line" size="slim" onClick={() => setAsk('copa')}>Encerrar campeonato</Btn>
              </section>
            ) : (
              <section className="stack">
                <p>Juntem várias partidas, de jogos diferentes, em uma disputa só. Nos modos de impostor valem os pontos da partida; nos outros, o pódio vale 3, 2 e 1.</p>
                <Btn onClick={() => setCreating(true)}>Criar campeonato</Btn>
              </section>
            )}
            {pastCups.length > 0 && (
              <section className="section" style={{ marginTop: 18 }}>
                <h2>Já terminaram</h2>
                <ul>
                  {pastCups.map((c) => {
                    const first = ranking(c.points).filter((x) => x.place === 1 && x.points > 0).map((x) => x.name);
                    return <li key={c.id} className="item"><span><b>{c.name}</b><span className="s">{first.length ? `Campeão: ${first.join(' e ')}` : 'Sem campeão'}. {matches(c.matches)}</span></span><span className="s">{day(c.endedAt ?? c.startedAt)}</span></li>;
                  })}
                </ul>
              </section>
            )}
          </>
        )}

        {tab === 'geral' && (people.length ? (
          <>
            <ul className="trophies">
              {trophies(stats).map((t) => (
                <li key={t.key}><Face id={t.avatar} /><div><span className="muted">{t.title}</span><b>{t.name}</b><span>{t.value}</span></div></li>
              ))}
            </ul>
            <ul className="rank" style={{ marginTop: 10 }}>
              {people.map((p, i) => (
                <li key={p.id}>
                  <span className="pl num">{i + 1}</span><Face id={p.avatar} />
                  <span className="nm" style={{ whiteSpace: 'normal' }}>{p.name}<span className="sub" style={{ display: 'block' }}>{p.wins} de {p.matches} vencidas.{p.asImpostor > 0 && ` Em segredo ${p.asImpostor}, venceu ${p.impostorWins}.`}{best(p.by)}{knows(p)}</span></span>
                  <span className="pt num">{p.points}</span>
                </li>
              ))}
            </ul>
            <Btn kind="line" size="slim" onClick={() => setAsk('tudo')}>Apagar estatísticas</Btn>
          </>
        ) : <Empty text="As estatísticas aparecem depois da primeira partida." />)}

        {tab === 'turmas' && (groups.length ? groups.map((g) => {
          const fav = Object.entries(g.games).sort((a, b) => b[1] - a[1])[0];
          return (
            <section key={g.id} className="section" style={{ marginTop: 10 }}>
              <h2>{g.name}</h2>
              <p className="muted" style={{ marginBottom: 6 }}>{matches(g.matches)}, a última em {day(g.lastAt)}.{fav && ` O jogo da casa é ${listing(fav[0] as PlayId).name}.`}</p>
              <Board board={g} wins />
            </section>
          );
        }) : <Empty text="Salve a turma como grupo e joguem: o retrospecto de cada grupo aparece aqui." />)}

        {tab === 'historico' && (history.length ? (
          <ul>
            {history.map((h) => (
              <li key={h.id} className="item">
                <span>
                  <b>{h.variant ? `${listing(h.mode).name} ${h.variant}` : listing(h.mode).name}{h.truth && `: ${h.truth}`}</b>
                  <span className="s">{h.crew && `${h.crew}. `}{h.winners.length ? `Venceu: ${h.winners.length > 5 ? `${h.winners.slice(0, 5).join(', ')} e mais ${h.winners.length - 5}` : h.winners.join(', ')}` : 'Sem vencedor'}</span>
                </span>
                <span className="s">{day(h.at)}</span>
              </li>
            ))}
          </ul>
        ) : <Empty text="Nenhuma partida terminada ainda." />)}
      </div>

      {creating && <NewCup onClose={() => setCreating(false)} />}
      {ask && (
        <Confirm
          title={ask === 'sessao' ? 'Zerar o placar?' : ask === 'copa' ? 'Encerrar agora?' : 'Apagar tudo?'}
          text={ask === 'sessao' ? 'Os pontos da sessão voltam a zero. As estatísticas gerais continuam.' : ask === 'copa' ? 'Quem está na frente fica como campeão, e a disputa vai para a lista das terminadas.' : 'Placar, campeonatos, estatísticas e histórico somem deste aparelho. Não dá para desfazer.'}
          yes={ask === 'sessao' ? 'Zerar' : ask === 'copa' ? 'Encerrar' : 'Apagar'} onClose={() => setAsk(null)}
          onYes={() => {
            if (ask === 'sessao') resetSession();
            else if (ask === 'copa') endCup(Date.now());
            else resetStats();
            setAsk(null);
          }}
        />
      )}
    </Screen>
  );
}

const Board = ({ board, wins }: { board: Session; wins?: boolean }) => (
  <ul className="rank">
    {ranking(board.points).map((r) => (
      <li key={r.id} className={r.place === 1 && r.points > 0 ? 'first' : ''}>
        <span className="pl num">{r.place}</span><Face id={r.avatar} />
        <span className="nm">{r.name}{wins && <span className="sub" style={{ display: 'block' }}>{board.points[r.id]?.wins ?? 0} {board.points[r.id]?.wins === 1 ? 'vitória' : 'vitórias'}</span>}</span>
        <span className="pt num">{r.points}</span>
      </li>
    ))}
  </ul>
);

function NewCup({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(5);
  const [open, setOpen] = useState(false);
  return (
    <Sheet title="Novo campeonato" onClose={onClose}>
      <form className="stack" onSubmit={(e) => (e.preventDefault(), useRecords.getState().startCup(name, open ? 0 : goal, Date.now()), onClose())}>
        <input className="field" value={name} maxLength={24} placeholder="Copa do churrasco" aria-label="Nome do campeonato" autoComplete="off" onChange={(e) => setName(e.target.value)} />
        {!open && <div className="opt inline"><div className="lbl">Partidas</div><Stepper value={goal} min={2} max={30} label="Partidas" onChange={setGoal} /></div>}
        <div className="opt inline"><div><div className="lbl">Sem número certo</div><div className="help">Vai até alguém encerrar.</div></div><Switch on={open} label="Sem número certo" onChange={setOpen} /></div>
        <Btn type="submit" quiet>Começar campeonato</Btn>
      </form>
    </Sheet>
  );
}

const Empty = ({ text }: { text: string }) => (
  <div className="empty">
    <div className="faces">{[7, 0, 11].map((i) => <Face key={i} id={i} />)}</div>
    <p>{text}</p>
  </div>
);
