import { useEffect, useState } from 'react';
import { cast, closeCount, countVote, decideAloud } from '../../engine/match';
import { BASE_MODES } from '../../engine/modes';
import { seatOf } from '../../engine/outcome';
import { EVERYBODY, NOBODY, type Id, type Match } from '../../engine/types';
import { allowedTargets, nextVoter, votesCast } from '../../engine/voting';
import { sfx } from '../../audio/sounds';
import { Face } from '../art/Face';
import { Btn } from '../components/basics';
import { Icon } from '../components/Icon';
import { Gate, PeoplePicker } from '../components/People';
import { toast } from '../components/toast';
import { play, Stage } from './shared';

export const DECLARATIONS: Record<string, string> = { [NOBODY]: 'Não tem impostor', [EVERYBODY]: 'Todos são impostores' };

export const targetName = (m: Match, t: string) => DECLARATIONS[t] ?? seatOf(m, t).player.name;

/** Quantos nomes cada um diz e quantos saem, sem contar o que a partida guarda em segredo. */
function sizes(m: Match) {
  const v = m.vote!;
  const { ballot } = BASE_MODES[m.base];
  const secret = ballot === 'eliminacao' && m.options.format === 'unica' && m.options.secretCount;
  const anyone = ballot === 'cenario' && v.limit > 1;
  return {
    each: anyone ? 'quantos nomes quiser' : v.limit > 1 ? `até ${v.limit} nomes` : 'um nome',
    leave: ballot !== 'eliminacao' || secret ? '' : v.slots > 1 ? `Saem os ${v.slots} mais votados.` : 'Sai o mais votado.',
    ranked: secret && v.limit > 1,
    total: anyone ? null : v.voters.length * v.limit,
  };
}

function Targets({ m, targets, selected, onChange, label, ranked = false }: { m: Match; targets: string[]; selected: string[]; onChange: (t: string[]) => void; label: string; ranked?: boolean }) {
  const { limit } = m.vote!;
  const people = targets.filter((t) => !t.startsWith('#')).map((t) => seatOf(m, t).player);
  const declarations = targets.filter((t) => t.startsWith('#'));
  const toggle = (id: Id) => {
    if (limit === 1) return onChange([id]);
    const rest = selected.filter((t) => !t.startsWith('#'));
    if (rest.includes(id)) return onChange(rest.filter((t) => t !== id));
    if (rest.length >= limit) return toast(`São no máximo ${limit}. Desmarque alguém para trocar.`);
    onChange([...rest, id]);
  };
  return (
    <PeoplePicker
      label={label} people={people} selected={selected} single={limit === 1} ranked={ranked} onToggle={toggle}
      extra={declarations.length > 0 && (
        <div className="declare">
          {declarations.map((d) => <button key={d} type="button" aria-pressed={selected.includes(d)} onClick={() => (sfx.tap(), onChange([d]))}>{DECLARATIONS[d]}</button>)}
        </div>
      )}
    />
  );
}

export function Voting({ m }: { m: Match }) {
  const v = m.vote!;
  const faccao = BASE_MODES[m.base].ballot === 'faccao';
  if (!faccao && m.options.voting === 'contagem') return <Counting m={m} />;
  if (!faccao && m.options.voting === 'verbal') return <Aloud key={v.revote} m={m} />;
  const voter = nextVoter(v);
  return voter ? <Ballot key={`${v.revote}-${voter}`} m={m} voter={voter} faccao={faccao} /> : null;
}

const NoDeal = () => <Btn kind="line" size="slim" onClick={() => play((x) => decideAloud(x, []))}>Não houve acordo</Btn>;

/** Cada um diz o voto em voz alta, alguém toca no nome, e o app soma. */
function Counting({ m }: { m: Match }) {
  const v = m.vote!;
  const { each, leave, total } = sizes(m);
  const sum = votesCast(v);
  const max = Math.max(1, ...Object.values(v.counts));
  const add = (t: string) => {
    if (countVote(m, t, 1) === m) return toast(total !== null && sum >= total ? 'Todo mundo já votou. Tire um voto para trocar.' : `${targetName(m, t)} já tem o máximo de votos.`);
    sfx.tap();
    play((x) => countVote(x, t, 1));
  };
  return (
    <Stage
      m={m} title={v.revote ? 'Desempate' : 'Votação'}
      foot={
        <>
          <Btn disabled={!sum} onClick={() => play(closeCount)}>{sum ? `Apurar ${sum} ${sum === 1 ? 'voto' : 'votos'}` : 'Toque em quem recebeu voto'}</Btn>
          {!sum && <NoDeal />}
        </>
      }
    >
      <div className="stack">
        <p className="muted">{v.revote ? 'Só entre quem empatou. ' : ''}Um por vez, cada um diz {each}. Toque no nome a cada voto. {leave}</p>
        <ul className="count" aria-label="Votos de cada pessoa">
          {[...v.declarations, ...v.candidates].map((t) => {
            const n = v.counts[t] ?? 0;
            const name = targetName(m, t);
            return (
              <li key={t}>
                <button type="button" className="less" disabled={!n} aria-label={`Tirar um voto: ${name}`} onClick={() => (sfx.toggle(false), play((x) => countVote(x, t, -1)))}><Icon name="menos" /></button>
                <button type="button" className="add" aria-label={`Voto em ${name}, ${n} até agora`} onClick={() => add(t)}>
                  <i style={{ transform: `scaleX(${n / max})` }} />
                  {t.startsWith('#') ? <Icon name="acusar" className="face" /> : <Face id={seatOf(m, t).player.avatar} />}
                  <b>{name}</b>
                  <span className="num">{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {total !== null && <p className="muted center" aria-live="polite">{sum} de {total} votos</p>}
      </div>
    </Stage>
  );
}

function Aloud({ m }: { m: Match }) {
  const [selected, setSelected] = useState<string[]>([]);
  const v = m.vote!;
  const { ranked } = sizes(m);
  const names = selected.map((t) => targetName(m, t));
  return (
    <Stage
      m={m} title={v.revote ? 'Desempate' : 'Votação'}
      foot={
        <>
          <Btn disabled={!selected.length} onClick={() => play((x) => decideAloud(x, selected))}>
            {!selected.length ? 'Quem a roda acusa?' : selected[0]!.startsWith('#') ? 'Declarar' : names.length === 1 ? `Acusar ${names[0]}` : `Acusar ${names.length} pessoas`}
          </Btn>
          <NoDeal />
        </>
      }
    >
      <div className="stack">
        <p className="muted">
          {v.revote ? 'Só entre quem empatou. ' : ''}No três, todos apontam ao mesmo tempo. {ranked ? `Marque até ${v.limit}, começando por quem recebeu mais dedos.` : v.slots > 1 ? `Marque os ${v.slots} que receberam mais dedos.` : 'Marque quem recebeu mais dedos.'}
        </p>
        <Targets m={m} label="Quem a roda acusa" targets={[...v.candidates, ...v.declarations]} selected={selected} onChange={setSelected} ranked={ranked} />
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
  const { each } = sizes(m);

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
        <p className="muted">{faccao ? 'Quem recebeu a mesma palavra que você? Marque quantos quiser: engano desconta ponto.' : `Quem está enganando a roda? Marque ${each}.`}</p>
        <Targets m={m} label="Seu voto" targets={allowedTargets(v, voter, m.options.selfVote && !faccao)} selected={selected} onChange={setSelected} />
      </div>
    </Stage>
  );
}
