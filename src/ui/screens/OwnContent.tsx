import { useState } from 'react';
import { sfx } from '../../audio/sounds';
import { GAMES, listing } from '../../games/catalog';
import type { CustomItem, CustomKind, GameId } from '../../games/types';
import { OWN_TEXT_LIMIT, useOwn } from '../../store/own';
import { Btn, Choice, IconBtn, Screen, Sheet } from '../components/basics';
import { toast } from '../components/toast';

const NONE: CustomItem[] = [];

/** Conteúdo que a turma escreve para um jogo. Fica só no aparelho. */
export function OwnContent({ game }: { game: GameId }) {
  const kinds = GAMES[game].custom ?? [];
  const [id, setId] = useState(kinds[0]!.id);
  const kind = kinds.find((k) => k.id === id)!;
  const items = useOwn((s) => s.items[game] ?? NONE);
  const mine = items.filter((x) => x.kind === id);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<CustomItem | null>(null);
  const { add, remove } = useOwn();

  const save = () => {
    const n = add(game, id, text);
    if (!n) return toast('Isso já está na lista.');
    sfx.tap();
    setText('');
    toast(n === 1 ? 'Entrou no sorteio.' : `${n} entraram no sorteio.`);
  };

  return (
    <Screen title={listing(game).name}>
      <div className="stack">
        {kinds.length > 1 && <Choice label="O que escrever" value={id} choices={kinds.map((k): [string, string] => [k.id, k.name])} onChange={setId} />}
        <form className="stack" onSubmit={(e) => (e.preventDefault(), save())}>
          <Help kind={kind} />
          <textarea className="field" value={text} aria-label={kind.name} placeholder={kind.placeholder} onChange={(e) => setText(e.target.value)} />
          <Btn type="submit" quiet disabled={!text.trim()}>Adicionar</Btn>
        </form>
        {mine.length > 0 && (
          <section className="section">
            <h2>{kind.name}</h2>
            <ul>
              {mine.map((x) => (
                <li key={x.id} className="item">
                  <button type="button" style={{ textAlign: 'left', minHeight: 58 }} aria-label={`Editar: ${x.text}`} onClick={() => (sfx.tap(), setEditing(x))}><b>{x.text}</b></button>
                  <IconBtn icon="lixo" label={`Apagar: ${x.text}`} onClick={() => remove(game, x.id)} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {editing && <Edit game={game} item={editing} onClose={() => setEditing(null)} />}
    </Screen>
  );
}

const Help = ({ kind }: { kind: CustomKind }) => <p className="muted">{kind.help ?? 'Um por linha.'}</p>;

function Edit({ game, item, onClose }: { game: GameId; item: CustomItem; onClose: () => void }) {
  const [text, setText] = useState(item.text);
  return (
    <Sheet title="Editar" onClose={onClose}>
      <form className="stack" onSubmit={(e) => (e.preventDefault(), useOwn.getState().edit(game, item.id, text), onClose())}>
        <textarea className="field" value={text} maxLength={OWN_TEXT_LIMIT} aria-label="Texto" onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))} />
        <Btn type="submit" quiet disabled={!text.trim()}>Salvar</Btn>
      </form>
    </Sheet>
  );
}
