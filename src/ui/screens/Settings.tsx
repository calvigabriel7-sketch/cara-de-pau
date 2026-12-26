import { useState } from 'react';
import { APP } from '../../config/app';
import { RELEASES, VERSION } from '../../pwa/changelog';
import { applyUpdate, checkForUpdate, usePwa } from '../../pwa/pwa';
import { useNav } from '../../store/nav';
import { useRecords } from '../../store/records';
import { useSettings, type Theme } from '../../store/settings';
import { Btn, Choice, Screen, Sheet, Switch } from '../components/basics';
import { toast } from '../components/toast';

const OFFLINE = {
  pronto: 'Tudo guardado no aparelho. Pode ligar o modo avião.',
  baixando: 'Ainda baixando. Fique conectado mais um pouco.',
  verificando: 'Conferindo o que já está guardado…',
  indisponivel: 'Este navegador não permite guardar o jogo. Tente o Chrome ou o Safari.',
};

export function Settings() {
  const s = useSettings();
  const { go } = useNav();
  const pwa = usePwa();
  const recent = useRecords((r) => r.recent.length + Object.values(r.seen).reduce((n, l) => n + l.length, 0));
  const [news, setNews] = useState(false);
  const row = (label: string, help: string, key: 'sound' | 'haptics' | 'motion') => (
    <div className="opt inline">
      <div><div className="lbl">{label}</div><div className="help">{help}</div></div>
      <Switch on={s[key]} label={label} onChange={(on) => s.set({ [key]: on })} />
    </div>
  );
  const check = async () => {
    if (!navigator.onLine) return toast('Sem internet agora.');
    await checkForUpdate(true);
    // A versão nova baixa em segundo plano e o aviso aparece sozinho.
    setTimeout(() => !usePwa.getState().updateReady && toast('Você já tem a versão mais recente.'), 1500);
  };

  return (
    <Screen title="Ajustes">
      <div className="stack lg">
        <section className="opts">
          <div className="opt" style={{ borderTop: 0 }}>
            <div className="lbl">Tema</div>
            <Choice<Theme> label="Tema" value={s.theme} choices={[['noite', 'Noite'], ['sol', 'Sol forte']]} onChange={(theme) => s.set({ theme })} />
            <div className="help">Sol forte usa branco, preto e contraste máximo, para ler na praia.</div>
          </div>
          {row('Sons', 'Batidas de madeira, relógio e vitória.', 'sound')}
          {row('Vibração', 'Só em aparelhos e navegadores que permitem. No iPhone não há.', 'haptics')}
          {row('Animações intensas', 'Chuva de bandeirinhas, giros e suspense.', 'motion')}
        </section>

        <section className="section">
          <h2>Conteúdo repetido</h2>
          <p className="muted">Os jogos evitam o que já saiu. {recent ? `${recent} itens na memória.` : 'Nada na memória por enquanto.'}</p>
          <Btn kind="line" size="slim" disabled={!recent} style={{ marginTop: 12 }} onClick={() => (useRecords.getState().clearRecent(), toast('Memória limpa. Tudo pode sair de novo.'))}>Esquecer o que já saiu</Btn>
        </section>

        <section className="section">
          <h2>No aparelho</h2>
          <p>{OFFLINE[pwa.offline]}</p>
          <p className="muted" style={{ marginTop: 6 }}>{APP.name} {VERSION}</p>
          <div className="stack" style={{ marginTop: 14 }}>
            {pwa.updateReady ? <Btn paper="verde" size="slim" disabled={pwa.updating} onClick={() => void applyUpdate()}>Atualizar agora</Btn> : <Btn kind="line" size="slim" onClick={() => void check()}>Procurar atualização</Btn>}
            <Btn kind="line" size="slim" onClick={() => setNews(true)}>Novidades</Btn>
            {!pwa.installed && <Btn kind="line" size="slim" onClick={() => go({ name: 'instalar' })}>Instalar como aplicativo</Btn>}
          </div>
        </section>
        <p className="muted small">Nomes, palavras e resultados ficam só neste aparelho. O jogo não envia nada para lugar nenhum.</p>
      </div>
      {news && <Sheet title="Novidades" onClose={() => setNews(false)}><News count={5} /></Sheet>}
    </Screen>
  );
}

export function News({ count }: { count: number }) {
  return (
    <>
      {RELEASES.slice(0, count).map((r) => (
        <section key={r.version}>
          <h3 style={{ fontSize: '1.3rem', marginBottom: 8 }}>Versão {r.version}</h3>
          <ul className="facts">{r.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </section>
      ))}
    </>
  );
}
