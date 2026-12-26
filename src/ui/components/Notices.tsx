import { applyUpdate, usePwa } from '../../pwa/pwa';
import { Icon } from './Icon';

export function UpdateNotice() {
  const { updateReady, updating } = usePwa();
  if (!updateReady) return null;
  return (
    <div className="notice p-verde">
      <div>
        <b>Versão nova pronta</b>
        <p>Já foi baixada. Seus dados continuam aqui.</p>
      </div>
      <button type="button" className="go" disabled={updating} onClick={() => void applyUpdate()}>{updating ? 'Trocando…' : 'Atualizar'}</button>
    </div>
  );
}

export function OfflineNote() {
  const offline = usePwa((s) => s.offline);
  if (offline === 'pronto') return <p className="offline-note"><Icon name="certo" /> Pronto para jogar sem internet</p>;
  if (offline === 'baixando') return <p className="offline-note">Guardando os jogos no aparelho…</p>;
  return <p className="offline-note" />;
}
