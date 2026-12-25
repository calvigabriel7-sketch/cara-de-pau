import { createRoot } from 'react-dom/client';
import { initPwa } from './pwa/pwa';
import { initNav } from './store/nav';
import { askForDurableStorage } from './store/storage';
import { App } from './ui/App';
import './ui/styles.css';

initNav();
initPwa();
askForDurableStorage();

createRoot(document.getElementById('root')!).render(<App />);
