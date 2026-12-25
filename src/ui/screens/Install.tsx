import { askInstall, isIos, usePwa } from '../../pwa/pwa';
import { APP } from '../../config/app';
import { Btn, Screen } from '../components/basics';
import { Icon, type IconName } from '../components/Icon';

const Step = ({ icon, title, text }: { icon: IconName; title: string; text: string }) => (
  <li><span className="pic"><Icon name={icon} /></span><div><b>{title}</b><span className="muted">{text}</span></div></li>
);

export function Install() {
  const { installed, installPrompt } = usePwa();
  const ios = isIos();
  if (installed) return <Screen title="Instalar"><p>{APP.name} já está instalado. É só abrir pelo ícone.</p></Screen>;
  return (
    <Screen title="Instalar" foot={installPrompt && <Btn icon="baixar" onClick={() => void askInstall()}>Instalar agora</Btn>}>
      <div className="stack lg">
        <p>Vira um ícone na tela inicial, abre em tela cheia e funciona sem internet. Não ocupa quase nada.</p>
        {ios ? (
          <ol className="phone-steps">
            <Step icon="compartilhar" title="Toque em Compartilhar" text="No Safari, é o quadrado com a seta para cima, na barra do navegador. Em versões novas, pode estar dentro do botão de três pontos." />
            <Step icon="mais" title="Adicionar à Tela de Início" text="Role a lista até achar. Se não aparecer, toque em Mais ou em Editar Ações." />
            <Step icon="certo" title="Confirme em Adicionar" text="Abra pelo ícone uma vez com internet antes de ir para a praia." />
          </ol>
        ) : (
          <ol className="phone-steps">
            <Step icon="menu" title="Abra o menu do navegador" text="No Chrome, os três pontinhos no canto de cima." />
            <Step icon="baixar" title="Instalar aplicativo" text="Também pode aparecer como Adicionar à tela inicial." />
            <Step icon="certo" title="Confirme em Instalar" text="Abra pelo ícone uma vez com internet antes de ir para a praia." />
          </ol>
        )}
      </div>
    </Screen>
  );
}
