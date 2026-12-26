import { useRef, useState } from 'react';
import { sfx } from '../../audio/sounds';
import { ADULT_CATEGORY, BUILTIN_CATEGORIES } from '../../content';
import { APP } from '../../config/app';
import { GAMES } from '../../games/catalog';
import { GAME_IDS } from '../../games/families';
import { useNav } from '../../store/nav';
import { useOwn } from '../../store/own';
import { useSettings } from '../../store/settings';
import { useWords } from '../../store/words';
import { shareFile } from '../share';
import { Btn, Confirm, IconBtn, Screen, Sheet, Switch } from '../components/basics';
import { Icon } from '../components/Icon';
import { toast } from '../components/toast';

export function Categories() {
  const { go } = useNav();
  const { categories, setCategories, toggleCategory, adult, setAdult } = useSettings();
  const words = useWords();
  const own = useOwn((s) => s.items);
  const [sheet, setSheet] = useState<null | 'nova' | 'adulto'>(null);
  const file = useRef<HTMLInputElement>(null);
  const builtin = BUILTIN_CATEGORIES.filter((c) => !c.adult);
  const all = [...builtin.map((c) => c.id), ...words.categories.map((c) => c.id), ...(adult ? [ADULT_CATEGORY] : [])];
  const everything = all.every((id) => categories.includes(id));
  const adultInfo = BUILTIN_CATEGORIES.find((c) => c.id === ADULT_CATEGORY)!;

  const read = async (f: File | undefined) => {
    if (!f) return;
    try {
      const n = words.importJson(await f.text());
      toast(n === 1 ? 'Uma categoria importada.' : `${n} categorias importadas.`);
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <Screen title="Palavras" side={<button type="button" className="link" onClick={() => (sfx.tap(), setCategories(everything ? [] : all))}>{everything ? 'Nenhuma' : 'Todas'}</button>}>
      <div className="stack lg">
        <section className="section">
          <p className="muted" style={{ marginBottom: 12 }}>Toque para ligar ou desligar. O jogo sorteia de tudo que estiver ligado.</p>
          <div className="choice">
            {builtin.map((c) => (
              <button key={c.id} type="button" className="pick" aria-pressed={categories.includes(c.id)} onClick={() => (sfx.toggle(!categories.includes(c.id)), toggleCategory(c.id))}>
                {c.name}<span className="n">{c.count}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>Da sua turma</h2>
          <p className="muted">Apelidos, piadas internas, lugares da cidade. Fica só neste aparelho.</p>
          <ul style={{ margin: '10px 0 14px' }}>
            {words.categories.map((c) => (
              <li key={c.id} className="item">
                <button type="button" style={{ textAlign: 'left', minHeight: 58 }} onClick={() => (sfx.tap(), go({ name: 'categoria', id: c.id }))}>
                  <b>{c.name}</b>
                  <span className="s">{c.words.length} {c.words.length === 1 ? 'palavra' : 'palavras'}. Toque para editar</span>
                </button>
                <Switch on={categories.includes(c.id)} label={`Usar ${c.name}`} onChange={() => toggleCategory(c.id)} />
              </li>
            ))}
          </ul>
          <div className="stack">
            <Btn size="slim" icon="mais" onClick={() => setSheet('nova')}>Criar categoria</Btn>
            <div className="row">
              <Btn kind="line" size="slim" onClick={() => file.current?.click()}>Importar</Btn>
              <Btn kind="line" size="slim" disabled={!words.categories.length} onClick={() => void shareFile(new Blob([words.exportJson()], { type: 'application/json' }), `${APP.storagePrefix}-categorias.json`)}>Exportar</Btn>
            </div>
          </div>
          <input
            ref={file} type="file" accept="application/json,.json" hidden data-testid="importar"
            onChange={(e) => {
              void read(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </section>

        <section className="section">
          <h2>Escreva para os jogos</h2>
          <p className="muted">Perguntas, desafios e frases da sua turma entram no sorteio de cada jogo.</p>
          <ul style={{ marginTop: 10 }}>
            {GAME_IDS.filter((id) => GAMES[id].custom).map((id) => {
              const n = own[id]?.length ?? 0;
              return (
                <li key={id}>
                  <button type="button" className="item" onClick={() => (sfx.tap(), go({ name: 'proprios', game: id }))}>
                    <span><b>{GAMES[id].name}</b><span className="s">{n ? `${n} da turma` : GAMES[id].custom!.map((k) => k.name).join(', ')}</span></span>
                    <Icon name="seta" className="chev" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="section">
          <h2>Só para maiores</h2>
          <div className="opt inline" style={{ borderTop: 0, paddingTop: 0 }}>
            <div>
              <div className="lbl">Conteúdo 18+</div>
              <div className="help">Libera a categoria {adultInfo.name} ({adultInfo.count} palavras) e os pacotes picantes dos jogos de festa.</div>
            </div>
            <Switch on={adult} label="Conteúdo 18+" onChange={(on) => (on ? setSheet('adulto') : setAdult(false))} />
          </div>
        </section>
      </div>

      {sheet === 'nova' && <NewCategory onClose={() => setSheet(null)} />}
      {sheet === 'adulto' && (
        <Confirm
          title="Todo mundo é maior?" text="As palavras e perguntas 18+ falam de sexo e bebida. Ligue só se a roda inteira tiver 18 anos ou mais."
          yes="Sim, somos todos maiores" no="Deixar desligado" danger={false} onClose={() => setSheet(null)}
          onYes={() => {
            setAdult(true);
            setSheet(null);
          }}
        />
      )}
    </Screen>
  );
}

function NewCategory({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const { go } = useNav();
  return (
    <Sheet title="Nova categoria" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const id = useWords.getState().create(name);
          onClose();
          // Espera a folha sair antes de empilhar a tela nova.
          setTimeout(() => go({ name: 'categoria', id }));
        }}
      >
        <input className="field" autoFocus value={name} maxLength={40} placeholder="Histórias da viagem" aria-label="Nome da categoria" onChange={(e) => setName(e.target.value)} />
        <Btn type="submit" quiet disabled={!name.trim()}>Criar</Btn>
      </form>
    </Sheet>
  );
}

export function CategoryEditor({ id }: { id: string }) {
  const { back } = useNav();
  const cat = useWords((s) => s.categories.find((c) => c.id === id));
  const { addWords, rename, remove, removeWord } = useWords();
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | 'nome' | 'apagar'>(null);
  const [name, setName] = useState(cat?.name ?? '');
  if (!cat) return <Screen title="Categoria"><p className="muted">Esta categoria foi apagada.</p></Screen>;
  const noClue = cat.words.filter((w) => !w.clue).length;
  const noAlt = cat.words.filter((w) => !w.alt).length;
  const word = cat.words.find((w) => w.id === editing);

  return (
    <Screen title={cat.name} side={<><IconBtn icon="ajustes" label="Renomear" onClick={() => setSheet('nome')} /><IconBtn icon="lixo" label="Apagar categoria" onClick={() => setSheet('apagar')} /></>}>
      <div className="stack">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const n = addWords(id, text);
            if (text.trim()) toast(n ? (n === 1 ? 'Palavra adicionada.' : `${n} palavras adicionadas.`) : 'Essas já estão na lista.');
            setText('');
          }}
        >
          <textarea className="field" style={{ minHeight: 92 }} value={text} aria-label="Palavras novas" placeholder={'Uma por linha ou com vírgula\nKombi do Beto | quebrou na serra | Fusca da Ana'} onChange={(e) => setText(e.target.value)} />
          <p className="muted small">Para já incluir pista e palavra parecida, separe com uma barra: palavra | pista | parecida.</p>
          <Btn type="submit" size="slim" quiet disabled={!text.trim()}>Adicionar</Btn>
        </form>
        {cat.words.length > 0 && (noClue > 0 || noAlt > 0) && (
          <p className="muted small">
            {noClue > 0 && `${noClue} sem pista não ${noClue === 1 ? 'entra' : 'entram'} no Impostor com Pista. `}
            {noAlt > 0 && `${noAlt} sem parecida não ${noAlt === 1 ? 'entra' : 'entram'} nos modos de palavra diferente.`}
          </p>
        )}
        <ul>
          {cat.words.map((w) => (
            <li key={w.id} className="item">
              <button type="button" style={{ textAlign: 'left', minHeight: 58 }} onClick={() => (sfx.tap(), setEditing(w.id))}>
                <b>{w.word}</b>
                <span className="s">{[w.clue && `Pista: ${w.clue}`, w.alt && `Parecida: ${w.alt}`].filter(Boolean).join('. ') || 'Toque para incluir pista e parecida'}</span>
              </button>
              <IconBtn icon="fechar" label={`Apagar ${w.word}`} onClick={() => removeWord(id, w.id)} />
            </li>
          ))}
        </ul>
      </div>

      {word && <WordEditor categoryId={id} word={word} onClose={() => setEditing(null)} />}
      {sheet === 'nome' && (
        <Sheet title="Renomear" onClose={() => setSheet(null)}>
          <form className="stack" onSubmit={(e) => (e.preventDefault(), rename(id, name), setSheet(null))}>
            <input className="field" autoFocus value={name} maxLength={40} aria-label="Nome da categoria" onChange={(e) => setName(e.target.value)} />
            <Btn type="submit" quiet disabled={!name.trim()}>Salvar</Btn>
          </form>
        </Sheet>
      )}
      {sheet === 'apagar' && (
        <Confirm
          title={`Apagar ${cat.name}?`} text={`${cat.words.length} palavras serão apagadas deste aparelho. Se quiser guardar uma cópia, exporte antes.`} yes="Apagar" onClose={() => setSheet(null)}
          onYes={() => {
            setSheet(null);
            back();
            setTimeout(() => remove(id), 250);
          }}
        />
      )}
    </Screen>
  );
}

function WordEditor({ categoryId, word, onClose }: { categoryId: string; word: { id: string; word: string; clue?: string; alt?: string }; onClose: () => void }) {
  const [w, setW] = useState({ word: word.word, clue: word.clue ?? '', alt: word.alt ?? '' });
  const field = (k: keyof typeof w, label: string, hint: string) => (
    <label className="stack" style={{ gap: 4 }}>
      <span className="lbl"><b>{label}</b></span>
      <input className="field" value={w[k]} maxLength={60} placeholder={hint} onChange={(e) => setW({ ...w, [k]: e.target.value })} />
    </label>
  );
  return (
    <Sheet title="Editar palavra" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!w.word.trim()) return;
          if (w.alt.trim().toLowerCase() === w.word.trim().toLowerCase()) return toast('A parecida precisa ser diferente da palavra.');
          useWords.getState().editWord(categoryId, { id: word.id, word: w.word.trim(), ...(w.clue.trim() ? { clue: w.clue.trim() } : {}), ...(w.alt.trim() ? { alt: w.alt.trim() } : {}) });
          onClose();
        }}
      >
        {field('word', 'Palavra', 'Kombi do Beto')}
        {field('clue', 'Pista para o impostor', 'Quebrou na serra')}
        {field('alt', 'Palavra parecida', 'Fusca da Ana')}
        <Btn type="submit" quiet disabled={!w.word.trim()}><Icon name="certo" /> Salvar</Btn>
      </form>
    </Sheet>
  );
}
