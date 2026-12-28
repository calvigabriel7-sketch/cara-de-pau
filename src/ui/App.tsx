import { useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { sfx } from '../audio/sounds';
import { APP } from '../config/app';
import { RELEASES, VERSION } from '../pwa/changelog';
import { useNav, useRoute, type Route } from '../store/nav';
import { useSettings } from '../store/settings';
import { Btn, Sheet } from './components/basics';
import { Toaster } from './components/toast';
import { MatchScreen } from './match/MatchScreen';
import { GameScreen } from './game/GameScreen';
import { Categories, CategoryEditor } from './screens/Categories';
import { GameDetail } from './screens/GameDetail';
import { Home } from './screens/Home';
import { Install } from './screens/Install';
import { OwnContent } from './screens/OwnContent';
import { OwnQuestions, QuestionEditor } from './screens/OwnQuestions';
import { Players } from './screens/Players';
import { Prepare } from './screens/Prepare';
import { Records } from './screens/Records';
import { News, Settings } from './screens/Settings';

function View({ route }: { route: Route }) {
  switch (route.name) {
    case 'inicio': return <Home />;
    case 'jogadores': return <Players next={route.next} />;
    case 'modo': return <GameDetail mode={route.mode} variant={route.variant} />;
    case 'preparar': return <Prepare mode={route.mode} />;
    case 'proprios': return route.game === 'sabendo' ? <OwnQuestions /> : <OwnContent game={route.game} />;
    case 'pergunta': return <QuestionEditor id={route.id} />;
    case 'categorias': return <Categories />;
    case 'categoria': return <CategoryEditor id={route.id} />;
    case 'placar': return <Records />;
    case 'ajustes': return <Settings />;
    case 'instalar': return <Install />;
    case 'partida': return <MatchScreen />;
    case 'jogo': return <GameScreen />;
  }
}

/** Mostra as novidades uma vez depois de atualizar. Quem acabou de instalar não vê nada. */
function WhatsNew() {
  const { seenVersion, set } = useSettings();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (seenVersion === VERSION) return;
    if (seenVersion !== null && RELEASES.some((r) => r.version === VERSION)) setOpen(true);
    set({ seenVersion: VERSION });
  }, [seenVersion, set]);
  if (!open) return null;
  return (
    <Sheet title="Jogo atualizado" onClose={() => setOpen(false)}>
      <News count={1} />
      <Btn onClick={() => setOpen(false)}>Boa</Btn>
    </Sheet>
  );
}

export function App() {
  const route = useRoute();
  const { dir, stack } = useNav();
  const { theme, motion: rich } = useSettings();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'noite' ? APP.themeColorDark : APP.themeColorLight);
  }, [theme]);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-calm', !rich);
  }, [rich]);
  useEffect(() => {
    if (stack.length > 1) sfx.page();
  }, [stack]);

  return (
    <MotionConfig reducedMotion={rich ? 'user' : 'always'}>
      <div className="app">
        <motion.div
          key={`${stack.length}-${route.name}`} className="screen"
          initial={{ x: dir * 28, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <View route={route} />
          {route.name === 'inicio' && <WhatsNew />}
        </motion.div>
        <Toaster />
      </div>
    </MotionConfig>
  );
}
