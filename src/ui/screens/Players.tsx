import { Reorder, useDragControls } from 'motion/react';
import { useRef, useState } from 'react';
import { sfx } from '../../audio/sounds';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../config/app';
import type { Player } from '../../engine/types';
import { nowPlaying } from '../../store/settings';
import type { PlayId } from '../../games/types';
import { useNav } from '../../store/nav';
import { FACE_COUNT, NAME_LIMIT, useRoster } from '../../store/roster';
import { Face } from '../art/Face';
import { Btn, Confirm, IconBtn, Screen, Sheet } from '../components/basics';
import { Icon } from '../components/Icon';
import { toast } from '../components/toast';

/** A turma. Com `next`, é parada no caminho para um jogo e mostra quantos ele pede. */
export function Players({ next }: { next?: PlayId | undefined }) {
  const { players, groups, add } = useRoster();
  const { stack, back, replace, home } = useNav();
  const [name, setName] = useState('');
  const [sheet, setSheet] = useState<null | 'lote' | 'grupos' | 'salvar' | 'limpar'>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const need = next ? nowPlaying(next).min : MIN_PLAYERS;
  const missing = need - players.length;
  const onward = () => {
    if (!next) return home();
    // Quem veio da preparação volta para ela; quem veio da ficha segue em frente.
    if (stack.at(-2)?.name === 'preparar') back();
    else replace({ name: 'preparar', mode: next });
  };

  const submit = (text: string) => {
    if (!text.trim()) return;
    const r = add(text);
    if (r.full) toast(`O limite é de ${MAX_PLAYERS} pessoas.`);
    else if (r.repeated.length) toast(`${r.repeated.join(', ')} já está na roda.`);
    if (r.added) sfx.tap();
    setName('');
  };

  return (
    <Screen
      title={players.length ? `${players.length} na roda` : 'Quem joga?'}
      side={groups.length > 0 && <button type="button" className="link" onClick={() => setSheet('grupos')}>Grupos</button>}
      foot={
        <Btn disabled={next !== undefined && missing > 0} onClick={onward}>
          {!next ? 'Escolher um jogo' : missing > 0 ? `Falta${missing > 1 ? 'm' : ''} ${missing} ${missing > 1 ? 'pessoas' : 'pessoa'}` : 'Continuar'}
        </Btn>
      }
    >
      <div className="stack">
        <form
          className="adder"
          onSubmit={(e) => {
            e.preventDefault();
            submit(name);
            input.current?.focus();
          }}
        >
          <input
            ref={input} className="field" value={name} placeholder="Nome ou apelido" aria-label="Nome ou apelido" autoComplete="off" autoCapitalize="words" enterKeyHint="next"
            // Vírgula ou colagem de lista já entram direto.
            onChange={(e) => (/[,;\n]/.test(e.target.value) ? submit(e.target.value) : setName(e.target.value.slice(0, NAME_LIMIT)))}
            onPaste={(e) => {
              const text = e.clipboardData.getData('text');
              if (/[,;\n]/.test(text)) {
                e.preventDefault();
                submit(text);
              }
            }}
          />
          <Btn type="submit" aria-label="Adicionar" quiet onClick={() => {}}><Icon name="mais" /></Btn>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button type="button" className="link" onClick={() => setSheet('lote')}>Colar lista</button>
          {players.length >= MIN_PLAYERS && <button type="button" className="link" onClick={() => setSheet('salvar')}>Salvar grupo</button>}
          {players.length > 0 && <button type="button" className="link" onClick={() => setSheet('limpar')}>Limpar</button>}
        </div>

        {players.length === 0 ? (
          <div className="empty">
            <div className="faces">{[2, 9, 15, 4].map((i) => <Face key={i} id={i} />)}</div>
            <p>{next ? `${nowPlaying(next).name} pede pelo menos ${need} pessoas.` : `Até ${MAX_PLAYERS} pessoas, um celular só.`} Sentem em roda e digitem os nomes nessa ordem.</p>
            {groups.length > 0 && <GroupList title="Ou chame um grupo" />}
          </div>
        ) : (
          <Reorder.Group axis="y" values={players} onReorder={(list) => useRoster.setState({ players: list })} className="people">
            {players.map((p, i) => <Row key={p.id} player={p} index={i} onEdit={() => setEditing(p.id)} />)}
          </Reorder.Group>
        )}
      </div>

      {sheet === 'lote' && <Batch onAdd={submit} onClose={() => setSheet(null)} />}
      {sheet === 'grupos' && <Groups onClose={() => setSheet(null)} />}
      {sheet === 'salvar' && <SaveGroup onClose={() => setSheet(null)} />}
      {sheet === 'limpar' && (
        <Confirm
          title="Limpar a roda?" text="Os nomes saem da lista. Grupos salvos e estatísticas continuam." yes="Limpar" onClose={() => setSheet(null)}
          onYes={() => {
            useRoster.getState().clear();
            setSheet(null);
          }}
        />
      )}
      {editing && <Edit player={players.find((p) => p.id === editing)!} onClose={() => setEditing(null)} />}
    </Screen>
  );
}

function Row({ player, index, onEdit }: { player: Player; index: number; onEdit: () => void }) {
  const drag = useDragControls();
  const { move, remove } = useRoster();
  return (
    <Reorder.Item value={player} dragListener={false} dragControls={drag} className="person" whileDrag={{ scale: 1.03 }} transition={{ duration: 0.18 }}>
      <button
        type="button" className="grip" aria-label={`Mover ${player.name}. Use as setas para cima e para baixo.`}
        onPointerDown={(e) => drag.start(e)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            move(player.id, index + (e.key === 'ArrowUp' ? -1 : 1));
          }
        }}
      >
        <Icon name="arrastar" />
      </button>
      <button type="button" aria-label={`Trocar a cara de ${player.name}`} onClick={onEdit}><Face id={player.avatar} size={50} /></button>
      <button type="button" className="who" onClick={onEdit}>{player.name}</button>
      <IconBtn icon="fechar" label={`Tirar ${player.name}`} onClick={() => remove(player.id)} />
    </Reorder.Item>
  );
}

function Edit({ player, onClose }: { player: Player; onClose: () => void }) {
  const { rename, setAvatar, players } = useRoster();
  const [name, setName] = useState(player.name);
  const save = () => {
    if (name.trim() !== player.name && !rename(player.id, name)) return toast(name.trim() ? 'Já tem alguém com esse nome.' : 'Escreva um nome.');
    onClose();
  };
  return (
    <Sheet title="Editar pessoa" onClose={onClose}>
      <form onSubmit={(e) => (e.preventDefault(), save())} className="stack">
        <input className="field" value={name} maxLength={NAME_LIMIT} aria-label="Nome" autoComplete="off" onChange={(e) => setName(e.target.value)} />
        <div className="face-grid" role="radiogroup" aria-label="Cara">
          {Array.from({ length: FACE_COUNT }, (_, i) => (
            <button key={i} type="button" role="radio" aria-checked={player.avatar === i} aria-label={`Cara ${i + 1}${players.some((p) => p.avatar === i && p.id !== player.id) ? ', em uso' : ''}`} onClick={() => (sfx.tap(), setAvatar(player.id, i))}>
              <Face id={i} />
            </button>
          ))}
        </div>
        <Btn type="submit" quiet>Pronto</Btn>
      </form>
    </Sheet>
  );
}

function Batch({ onAdd, onClose }: { onAdd: (t: string) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  return (
    <Sheet title="Vários nomes" onClose={onClose}>
      <p className="muted">Um por linha ou separados por vírgula.</p>
      <textarea className="field" value={text} aria-label="Nomes" autoFocus autoCapitalize="words" placeholder={'Ana\nBeto\nCaio, Duda'} onChange={(e) => setText(e.target.value)} />
      <Btn disabled={!text.trim()} onClick={() => (onAdd(text), onClose())}>Adicionar todos</Btn>
    </Sheet>
  );
}

function SaveGroup({ onClose }: { onClose: () => void }) {
  const { saveGroup, groups, groupId } = useRoster();
  // Grupo já aberto: salvar com o mesmo nome atualiza quem faz parte dele.
  const [name, setName] = useState(groups.find((g) => g.id === groupId)?.name ?? '');
  return (
    <Sheet title="Salvar grupo" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          saveGroup(name);
          toast('Grupo salvo.');
          onClose();
        }}
      >
        <input className="field" value={name} maxLength={24} autoFocus placeholder={`Turma ${groups.length + 1}`} aria-label="Nome do grupo" onChange={(e) => setName(e.target.value)} />
        <Btn type="submit" quiet>Salvar</Btn>
      </form>
    </Sheet>
  );
}

/** Grupos salvos em linhas grandes: um toque e a roda está pronta. */
function GroupList({ title }: { title: string }) {
  const { groups, loadGroup } = useRoster();
  return (
    <section className="group-list" aria-label={title}>
      <h2>{title}</h2>
      {groups.map((g) => (
        <button key={g.id} type="button" onClick={() => (sfx.tap(), loadGroup(g.id))}>
          <span className="faces">{g.players.slice(0, 5).map((p) => <Face key={p.id} id={p.avatar} />)}</span>
          <span><b>{g.name}</b><span className="s">{g.players.length} pessoas</span></span>
        </button>
      ))}
    </section>
  );
}

function Groups({ onClose }: { onClose: () => void }) {
  const { groups, loadGroup, deleteGroup } = useRoster();
  return (
    <Sheet title="Grupos salvos" onClose={onClose}>
      {groups.length === 0 && <p className="muted">Nenhum grupo por enquanto.</p>}
      <ul>
        {groups.map((g) => (
          <li key={g.id} className="item">
            <button type="button" style={{ textAlign: 'left', minHeight: 58 }} onClick={() => (sfx.tap(), loadGroup(g.id), onClose())}>
              <b>{g.name}</b>
              <span className="s">{g.players.map((p) => p.name).join(', ')}</span>
            </button>
            <IconBtn icon="lixo" label={`Apagar o grupo ${g.name}`} onClick={() => deleteGroup(g.id)} />
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
