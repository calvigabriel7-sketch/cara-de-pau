/** Perguntas que a turma escreve para o Tá Sabendo?: lista, editor, importar e exportar. Tudo fica no aparelho. */
import { useMemo, useRef, useState } from 'react';
import { sfx } from '../../audio/sounds';
import { APP } from '../../config/app';
import { PACKS } from '../../games/sabendo/card';
import { flaw, fromFile, LIMITS, ownCat, ownCats, OWN_KIND, pack, toFile, unpack, type OwnQuestion } from '../../games/sabendo/own';
import type { Level } from '../../games/sabendo/types';
import type { CustomItem } from '../../games/types';
import { useNav } from '../../store/nav';
import { OWN_LIMIT, useOwn } from '../../store/own';
import { Btn, Choice, Confirm, IconBtn, Screen, Sheet } from '../components/basics';
import { toast } from '../components/toast';
import { shareFile } from '../share';

const NONE: CustomItem[] = [];
const LEVELS: [Level, string][] = [['facil', 'Fácil'], ['medio', 'Média'], ['dificil', 'Difícil'], ['especialista', 'Especialista']];
const levelName = (l: Level) => LEVELS.find(([id]) => id === l)![1];
const catLabel = (q: OwnQuestion) => PACKS.find((p) => p.id === q.cat)?.name ?? q.catName;
const plain = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();

/** Guarda as que ainda não existem, pela pergunta. Devolve quantas entraram. */
function save(list: OwnQuestion[]): number {
  const items = useOwn.getState().items.sabendo ?? NONE;
  const have = new Set(items.flatMap((x) => { const q = unpack(x.text); return q ? [plain(q.text)] : []; }));
  // A mesma categoria escrita de outro jeito fica com a grafia de quem chegou primeiro.
  const names = new Map(ownCats(items).map((c) => [c.id, c.name]));
  const named = list.map((q) => { if (!names.has(q.cat)) names.set(q.cat, q.catName); return { ...q, catName: names.get(q.cat)! }; });
  const fresh = named.filter((q) => { const k = plain(q.text); if (have.has(k)) return false; have.add(k); return true; });
  return useOwn.getState().put('sabendo', OWN_KIND, fresh.map(pack));
}

export function OwnQuestions() {
  const { go } = useNav();
  const items = useOwn((s) => s.items.sabendo ?? NONE);
  const list = useMemo(() => items.flatMap((x) => { const q = unpack(x.text); return q ? [{ id: x.id, q }] : []; }), [items]);
  const groups = useMemo(() => Object.entries(Object.groupBy(list, ({ q }) => catLabel(q))).sort(([a], [b]) => a.localeCompare(b, 'pt-BR')), [list]);
  const [sheet, setSheet] = useState<null | 'importar'>(null);
  const [gone, setGone] = useState<{ id: string; text: string } | null>(null);
  const full = items.length >= OWN_LIMIT;

  return (
    <Screen title="Perguntas da turma" foot={<Btn icon="mais" disabled={full} onClick={() => go({ name: 'pergunta' })}>{full ? `Limite de ${OWN_LIMIT} perguntas` : 'Nova pergunta'}</Btn>}>
      <div className="stack lg">
        <section className="stack">
          <p className="muted">{list.length ? 'Entram no sorteio junto com as do jogo. Ficam só neste aparelho.' : 'Escreva sobre a cidade, a família ou a turma. Entram no sorteio junto com as do jogo e ficam só neste aparelho.'}</p>
          <div className="row">
            <Btn kind="line" size="slim" onClick={() => setSheet('importar')}>Importar</Btn>
            <Btn kind="line" size="slim" disabled={!list.length} onClick={() => void shareFile(new Blob([toFile(items)], { type: 'application/json' }), `${APP.storagePrefix}-perguntas.json`)}>Exportar</Btn>
          </div>
        </section>
        {groups.map(([name, qs]) => (
          <section key={name} className="section">
            <h2>{name}</h2>
            <ul>
              {qs!.map(({ id, q }) => (
                <li key={id} className="item">
                  <button type="button" style={{ textAlign: 'left', minHeight: 58 }} aria-label={`Editar: ${q.text}`} onClick={() => (sfx.tap(), go({ name: 'pergunta', id }))}><b>{q.text}</b><span className="s">{q.options[0]}. {levelName(q.level)}</span></button>
                  <IconBtn icon="lixo" label={`Apagar: ${q.text}`} onClick={() => setGone({ id, text: q.text })} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {sheet === 'importar' && <Import onClose={() => setSheet(null)} />}
      {gone && <Confirm title="Apagar a pergunta?" text={gone.text} yes="Apagar" onClose={() => setGone(null)} onYes={() => (useOwn.getState().remove('sabendo', gone.id), setGone(null))} />}
    </Screen>
  );
}

function Import({ onClose }: { onClose: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const take = (raw: string) => {
    const { good, bad } = fromFile(raw);
    const n = save(good);
    if (!good.length) return toast('Não deu para ler nenhuma pergunta daí.');
    const twin = good.length - n;
    const rest = [twin > 0 && (twin === 1 ? 'uma já estava aqui' : `${twin} já estavam aqui`), bad > 0 && (bad === 1 ? 'uma veio incompleta' : `${bad} vieram incompletas`)].filter(Boolean).join(', ');
    toast(`${n === 0 ? 'Nenhuma pergunta nova' : n === 1 ? 'Uma pergunta entrou' : `${n} perguntas entraram`}${rest ? `; ${rest}` : ''}.`);
    onClose();
  };
  return (
    <Sheet title="Importar perguntas" onClose={onClose}>
      <p>Abra um arquivo exportado daqui, ou cole uma lista com uma pergunta por linha.</p>
      <Btn kind="line" onClick={() => file.current?.click()}>Escolher arquivo</Btn>
      <input
        ref={file} type="file" accept=".json,.txt,.csv,application/json,text/plain,text/csv" hidden data-testid="importar-perguntas"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void f.text().then(take);
        }}
      />
      <textarea className="field" value={text} aria-label="Lista de perguntas" placeholder="Quem chegou atrasado no casamento?; Tio Beto; Vó Lurdes; O padre; Ninguém; Família; fácil" onChange={(e) => setText(e.target.value)} />
      <p className="muted">Separe com ponto e vírgula: pergunta, resposta certa, três erradas, categoria, dificuldade e, se quiser, a explicação.</p>
      <Btn disabled={!text.trim()} onClick={() => take(text)}>Importar a lista</Btn>
    </Sheet>
  );
}

const BLANK: OwnQuestion = { text: '', options: ['', '', '', ''], cat: '', catName: '', level: 'medio', why: '' };
const NEW = '+';

export function QuestionEditor({ id }: { id?: string | undefined }) {
  const { back } = useNav();
  const items = useOwn((s) => s.items.sabendo ?? NONE);
  const mine = useMemo(() => ownCats(items), [items]);
  const [q, setQ] = useState<OwnQuestion>(() => (id && unpack(items.find((x) => x.id === id)?.text ?? '')) || { ...BLANK, ...(mine[0] ? { cat: mine[0].id, catName: mine[0].name } : {}) });
  // Sem nenhuma categoria da turma ainda, já começa pedindo o nome da primeira.
  const [fresh, setFresh] = useState(!q.cat);
  const [tried, setTried] = useState(false);
  const first = useRef<HTMLTextAreaElement>(null);
  const set = (patch: Partial<OwnQuestion>) => setQ({ ...q, ...patch });
  const option = (i: number, v: string) => set({ options: q.options.map((o, k) => (k === i ? v : o)) as OwnQuestion['options'] });
  const ready: OwnQuestion = fresh ? { ...q, cat: q.catName.trim() ? ownCat(q.catName) : '' } : q;
  const why = flaw(ready);
  const twin = !why && items.some((x) => x.id !== id && plain(unpack(x.text)?.text ?? '') === plain(q.text));

  const submit = () => {
    if (why || twin) return setTried(true);
    // Mesmo nome de uma que já existe cai nela, com a grafia de antes.
    const same = mine.find((c) => c.id === ready.cat);
    const text = pack(same ? { ...ready, catName: same.name } : ready);
    useOwn.getState().put('sabendo', OWN_KIND, [text], id);
    sfx.tap();
    toast(id ? 'Pergunta corrigida.' : 'Entrou no sorteio.');
    if (id) return back();
    setQ({ ...BLANK, cat: ready.cat, catName: same?.name ?? ready.catName, level: q.level });
    setFresh(false);
    setTried(false);
    // Pronto para a próxima: volta ao alto, com o cursor na pergunta.
    first.current?.closest('.body')?.scrollTo(0, 0);
    first.current?.focus({ preventScroll: true });
  };

  return (
    <Screen
      title={id ? 'Editar pergunta' : 'Nova pergunta'}
      foot={<>{tried && (why || twin) && <p className="warn" role="alert">{why ?? 'Essa pergunta já está na lista.'}</p>}<Btn quiet onClick={submit}>{id ? 'Salvar' : 'Guardar pergunta'}</Btn></>}
    >
      <form className="stack" onSubmit={(e) => (e.preventDefault(), submit())}>
        <label className="lined"><span className="lbl">Pergunta</span><textarea ref={first} className="field short" value={q.text} maxLength={LIMITS.text} onChange={(e) => set({ text: e.target.value.replace(/\n/g, ' ') })} /></label>
        <label className="lined"><span className="lbl">Resposta certa</span><input className="field good" value={q.options[0]} maxLength={LIMITS.option} autoComplete="off" onChange={(e) => option(0, e.target.value)} /></label>
        <fieldset className="lined">
          <legend className="lbl">Três erradas</legend>
          {[1, 2, 3].map((i) => <input key={i} className="field" value={q.options[i]} maxLength={LIMITS.option} autoComplete="off" aria-label={`Resposta errada ${i}`} onChange={(e) => option(i, e.target.value)} />)}
        </fieldset>
        <label className="lined">
          <span className="lbl">Categoria</span>
          <select
            className="field" value={fresh ? NEW : q.cat}
            onChange={(e) => {
              const cat = e.target.value;
              setFresh(cat === NEW);
              set(cat === NEW ? { cat: '', catName: '' } : { cat, catName: mine.find((c) => c.id === cat)?.name ?? PACKS.find((p) => p.id === cat)!.name });
            }}
          >
            <option value={NEW}>Criar uma categoria</option>
            {mine.length > 0 && <optgroup label="Da turma">{mine.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}
            <optgroup label="Do jogo">{PACKS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
          </select>
        </label>
        {fresh && <input className="field" value={q.catName} maxLength={LIMITS.cat} placeholder="Nome da categoria nova" aria-label="Nome da categoria nova" autoComplete="off" onChange={(e) => set({ catName: e.target.value })} />}
        <div className="lined"><span className="lbl">Dificuldade</span><Choice label="Dificuldade" value={q.level} choices={LEVELS} onChange={(level) => set({ level })} /></div>
        <label className="lined"><span className="lbl">Explicação, se quiser</span><textarea className="field short" value={q.why} maxLength={LIMITS.why} onChange={(e) => set({ why: e.target.value.replace(/\n/g, ' ') })} /></label>
      </form>
    </Screen>
  );
}
