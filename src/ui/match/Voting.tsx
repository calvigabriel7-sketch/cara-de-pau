import { useEffect, useState } from 'react';
import { allowsMulti, cast, decideAloud } from '../../engine/match';
import { BASE_MODES } from '../../engine/modes';
import { seatOf } from '../../engine/outcome';
import { EVERYBODY, NOBODY, type Id, type Match } from '../../engine/types';
import { allowedTargets, nextVoter } from '../../engine/voting';
import { sfx } from '../../audio/sounds';
import { Btn } from '../components/basics';
import { Gate, PeoplePicker } from '../components/People';
import { play, Stage } from './shared';

export const DECLARATIONS: Record<string, string> = { [NOBODY]: 'Não tem impostor', [EVERYBODY]: 'Todos são impostores' };

export const targetName = (m: Match, t: string) => DECLARATIONS[t] ?? seatOf(m, t).player.name;

function Targets({ m, targets, selected, onChange, label }: { m: Match; targets: string[]; selected: string[]; onChange: (t: string[]) => void; label: string }) {
  const multi = allowsMulti(m);
  const people = targets.filter((t) => !t.startsWith('#')).map((t) => seatOf(m, t).player);
  const declarations = targets.filter((t) => t.startsWith('#'));
  const toggle = (id: Id) => {
    if (!multi) return onChange([id]);
    const rest = selected.filter((t) => !t.startsWith('#'));
    onChange(rest.includes(id) ? rest.filter((t) => t !== id) : [...rest, id]);
  };
  return (
    <PeoplePicker
      label={label} people={people} selected={selected} single={!multi} onToggle={toggle}
      extra={declarations.length > 0 && (
        <div className="declare">
          {declarations.map((d) => <button key={d} type="button" aria-pressed={selected.includes(d)} onClick={() => (sfx.tap(), onChange([d]))}>{DECLARATIONS[d]}</button>)}
        </div>
      )}
    />
  );
}

export function Voting({ m }: { m: Match }) {
  const faccao = BASE_MODES[m.base].ballot === 'faccao';
  if (!faccao && m.options.voting === 'verbal') return <Aloud key={m.vote!.revote} m={m} />;
  const voter = nextVoter(m.vote!);
  return voter ? <Ballot key={`${m.vote!.revote}-${voter}`} m={m} voter={voter} faccao={faccao} /> : null;
}

function Aloud({ m }: { m: Match }) {
  const [selected, setSelected] = useState<string[]>([]);
  const v = m.vote!;
  const names = selected.map((t) => targetName(m, t));
  return (
    <Stage
      m={m} title={v.revote ? 'Desempate' : 'Votação'}
      foot={
        <>
          <Btn disabled={!selected.length} onClick={() => play((x) => decideAloud(x, selected))}>
            {!selected.length ? 'Quem a roda acusa?' : selected[0]!.startsWith('#') ? 'Declarar' : names.length === 1 ? `Acusar ${names[0]}` : `Acusar ${names.length} pessoas`}
          </Btn>
          <Btn kind="line" size="slim" onClick={() => play((x) => decideAloud(x, []))}>Não houve acordo</Btn>
        </>
      }
    >
      <div className="stack">
        <p className="muted">{v.revote ? 'Só entre quem empatou. ' : ''}No três, todos apontam ao mesmo tempo. Marque quem recebeu mais dedos.</p>
        <Targets m={m} label="Quem a roda acusa" targets={[...v.candidates, ...v.declarations]} selected={selected} onChange={setSelected} />
      </div>
    </Stage>
  );
}

function Ballot({ m, voter, faccao }: { m: Match; voter: Id; faccao: boolean }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const v = m.vote!;
  const p = seatOf(m, voter).player;
  const done = v.voters.indexOf(voter);

  // Saiu do app no meio do voto: volta para a tela neutra, sem a escolha marcada.
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === 'visible') return;
      setOpen(false);
      setSelected([]);
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  const title = v.revote ? 'Desempate' : `Voto ${done + 1} de ${v.voters.length}`;
  if (!open)
    return (
      <Stage m={m} title={title} fit foot={<Btn onClick={() => setOpen(true)}>Votar em segredo</Btn>}>
        <Gate player={p} text={faccao ? 'Marque quem está na sua facção. Ninguém mais olha.' : 'Escolha sem deixar ninguém ver.'} />
      </Stage>
    );
  return (
    <Stage m={m} title={p.name} foot={<Btn disabled={!selected.length} onClick={() => play((x) => cast(x, voter, selected))}>{selected.length > 1 ? `Confirmar ${selected.length}` : 'Confirmar'}</Btn>}>
      <div className="stack">
        <p className="muted">{faccao ? 'Quem recebeu a mesma palavra que você? Marque quantos quiser: engano desconta ponto.' : allowsMulti(m) ? 'Pode acusar mais de uma pessoa.' : 'Quem está enganando a roda?'}</p>
        <Targets m={m} label="Seu voto" targets={allowedTargets(v, voter, m.options.selfVote && !faccao)} selected={selected} onChange={setSelected} />
      </div>
    </Stage>
  );
}
