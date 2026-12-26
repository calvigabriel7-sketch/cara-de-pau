import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import { openDiscussion, openVote, registerAnswers } from '../../engine/match';
import { alive, inRound } from '../../engine/outcome';
import type { AnswerKind, Id, Match, Player } from '../../engine/types';
import { Face } from '../art/Face';
import { Btn } from '../components/basics';
import { now, play, Stage } from './shared';

/** Campo de resposta no formato que a pergunta pede. */
export function AnswerField({ kind, people, value, label, onChange }: { kind: AnswerKind; people: Player[]; value: string; label: string; onChange: (v: string) => void }) {
  if (kind === 'nota')
    return (
      <div className="notes" role="radiogroup" aria-label={label}>
        {Array.from({ length: 11 }, (_, n) => String(n)).map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} onClick={() => (sfx.tap(), onChange(n))}>{n}</button>
        ))}
      </div>
    );
  if (kind === 'jogador')
    return (
      <div className="choice" role="radiogroup" aria-label={label}>
        {people.map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={value === p.name} className="pick" onClick={() => (sfx.tap(), onChange(p.name))}>{p.name}</button>
        ))}
      </div>
    );
  return (
    <input
      className="field" value={value} aria-label={label} maxLength={60} autoComplete="off" enterKeyHint="done"
      {...(kind === 'numero' ? { inputMode: 'numeric' as const, placeholder: 'Um número' } : { placeholder: 'Sua resposta' })}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
}

/** Uma pessoa só anota as respostas ditas em voz alta, sem mostrar a pergunta. */
export function Register({ m }: { m: Match }) {
  const [answers, setAnswers] = useState<Record<Id, string>>({});
  const [i, setI] = useState(0);
  const people = alive(m).map((s) => s.player);
  const p = people[i]!;
  const value = answers[p.id] ?? '';
  const last = i === people.length - 1;
  return (
    <Stage
      m={m} title={`Resposta ${i + 1} de ${people.length}`}
      foot={
        <div className={i > 0 ? 'row' : ''}>
          {i > 0 && <Btn kind="line" onClick={() => setI(i - 1)}>Anterior</Btn>}
          <Btn disabled={!value.trim()} onClick={() => (last ? play((x) => registerAnswers(x, answers)) : setI(i + 1))}>{last ? 'Ver o mural' : 'Próxima'}</Btn>
        </div>
      }
    >
      <div className="stack">
        {i === 0 && <p className="muted">Uma pessoa segura o celular e anota. Digam só a resposta, nunca a pergunta.</p>}
        <div className="starter"><Face id={p.avatar} /><div><p>Resposta de</p><h2>{p.name}</h2></div></div>
        <AnswerField key={p.id} kind={m.content.answerKind ?? 'texto'} people={people} value={value} label={`Resposta de ${p.name}`} onChange={(v) => setAnswers({ ...answers, [p.id]: v })} />
      </div>
    </Stage>
  );
}

/** Respostas da rodada atual ou, com `answers`, de uma que já passou. */
export const AnswerList = ({ m, answers }: { m: Match; answers?: Record<Id, string> }) => (
  <ul className="answers">
    {(answers ? m.seats.filter((s) => s.player.id in answers) : inRound(m)).map(({ player: p }) => (
      <li key={p.id}><Face id={p.avatar} /><div><p className="nm">{p.name}</p><p className="an">{(answers ?? m.answers)[p.id] ?? 'Não respondeu'}</p></div></li>
    ))}
  </ul>
);

export function Mural({ m }: { m: Match }) {
  return (
    <Stage
      m={m} title={m.options.hideQuestion ? 'As respostas' : 'A pergunta era'}
      foot={<><Btn onClick={() => play((x) => openDiscussion(x, now()))}>Discutir</Btn><Btn kind="line" size="slim" onClick={() => play(openVote)}>Votar direto</Btn></>}
    >
      <div className="stack">
        {m.options.hideQuestion ? <p className="big-q">A pergunta fica escondida até o fim.</p> : <p className="big-q">{m.content.truth}</p>}
        <p className="muted">{m.options.hideQuestion ? 'Cada um defende a sua resposta sem dizer o que perguntaram.' : m.round > 1 ? 'Tem gente que recebeu outra. Cada um explica a sua resposta.' : 'Alguém aqui respondeu outra pergunta. Cada um explica a sua.'}</p>
        <AnswerList m={m} />
      </div>
    </Stage>
  );
}
