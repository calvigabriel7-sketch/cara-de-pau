import { useState } from 'react';
import { MODES } from '../../engine/modes';
import { ranking, trophies } from '../../engine/stats';
import { useRecords } from '../../store/records';
import { Face } from '../art/Face';
import { Btn, Choice, Confirm, Screen } from '../components/basics';

type Tab = 'sessao' | 'geral' | 'historico';

export function Records() {
  const { session, stats, history, resetSession, resetStats } = useRecords();
  const [tab, setTab] = useState<Tab>('sessao');
  const [ask, setAsk] = useState<null | 'sessao' | 'tudo'>(null);
  const people = Object.values(stats).sort((a, b) => b.wins - a.wins || b.points - a.points || b.matches - a.matches);

  return (
    <Screen title="Placar">
      <div className="stack">
        <Choice<Tab> label="Ver" value={tab} choices={[['sessao', 'Sessão'], ['geral', 'Geral'], ['historico', 'Histórico']]} onChange={setTab} />

        {tab === 'sessao' && (session ? (
          <>
            <p className="muted">{session.matches} {session.matches === 1 ? 'partida' : 'partidas'} neste campeonato.</p>
            <ul className="rank">
              {ranking(session.points).map((r) => (
                <li key={r.id} className={r.place === 1 && r.points > 0 ? 'first' : ''}>
                  <span className="pl num">{r.place}</span><Face id={r.avatar} /><span className="nm">{r.name}</span><span className="pt num">{r.points}</span>
                </li>
              ))}
            </ul>
            <Btn kind="line" size="slim" onClick={() => setAsk('sessao')}>Zerar e começar outro</Btn>
          </>
        ) : <Empty text="O placar começa sozinho na primeira partida." />)}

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
                  <span className="nm" style={{ whiteSpace: 'normal' }}>{p.name}<span className="sub" style={{ display: 'block' }}>{p.wins} de {p.matches} vencidas. {p.asImpostor > 0 ? `Em segredo ${p.asImpostor}, venceu ${p.impostorWins}` : 'Nunca em papel secreto'}</span></span>
                  <span className="pt num">{p.points}</span>
                </li>
              ))}
            </ul>
            <Btn kind="line" size="slim" onClick={() => setAsk('tudo')}>Apagar estatísticas</Btn>
          </>
        ) : <Empty text="As estatísticas aparecem depois da primeira partida." />)}

        {tab === 'historico' && (history.length ? (
          <ul>
            {history.map((h) => (
              <li key={h.id} className="item">
                <span>
                  <b>{MODES[h.mode].name}: {h.truth}</b>
                  <span className="s">{h.winners.length ? `Venceu: ${h.winners.length > 5 ? `${h.winners.slice(0, 5).join(', ')} e mais ${h.winners.length - 5}` : h.winners.join(', ')}` : 'Ninguém venceu'}</span>
                </span>
                <span className="s">{new Date(h.at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
              </li>
            ))}
          </ul>
        ) : <Empty text="Nenhuma partida terminada ainda." />)}
      </div>

      {ask && (
        <Confirm
          title={ask === 'sessao' ? 'Zerar o placar?' : 'Apagar tudo?'}
          text={ask === 'sessao' ? 'Os pontos da sessão voltam a zero. As estatísticas gerais continuam.' : 'Placar, estatísticas e histórico somem deste aparelho. Não dá para desfazer.'}
          yes={ask === 'sessao' ? 'Zerar' : 'Apagar'} onClose={() => setAsk(null)}
          onYes={() => {
            if (ask === 'sessao') resetSession();
            else resetStats();
            setAsk(null);
          }}
        />
      )}
    </Screen>
  );
}

const Empty = ({ text }: { text: string }) => (
  <div className="empty">
    <div className="faces">{[7, 0, 11].map((i) => <Face key={i} id={i} />)}</div>
    <p>{text}</p>
  </div>
);
