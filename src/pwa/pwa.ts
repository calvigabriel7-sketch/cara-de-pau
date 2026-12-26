import { create } from 'zustand';
import { registerSW } from 'virtual:pwa-register';

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type OfflineState = 'verificando' | 'baixando' | 'pronto' | 'indisponivel';

interface PwaState {
  offline: OfflineState;
  updateReady: boolean;
  updating: boolean;
  installPrompt: InstallPrompt | null;
  installed: boolean;
  online: boolean;
}

const standalone = () =>
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true;

export const usePwa = create<PwaState>()(() => ({
  offline: 'verificando',
  updateReady: false,
  updating: false,
  installPrompt: null,
  installed: standalone(),
  online: navigator.onLine,
}));

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let applyWaiting: ((reload?: boolean) => Promise<void>) | null = null;
let registration: ServiceWorkerRegistration | undefined;

/**
 * Confere no cache, de verdade, se tudo o que a página usa está guardado. O Service Worker
 * só fica ativo depois de baixar a lista completa, então os dois testes juntos bastam.
 */
export async function verifyOffline(): Promise<boolean> {
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg?.active) return false;
  const names = (await caches.keys()).filter((n) => n.includes('precache'));
  if (!names.length) return false;
  const base = new URL('./', document.baseURI);
  const used = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(base.href) && /\.(js|css|woff2)(\?|$)/.test(u));
  const needed = [new URL('index.html', base).href, ...used];
  const found = await Promise.all(needed.map((u) => caches.match(u, { ignoreSearch: true })));
  return found.every(Boolean);
}

async function refreshOffline() {
  const ok = await verifyOffline().catch(() => false);
  if (ok) usePwa.setState({ offline: 'pronto' });
  return ok;
}

/** Procura versão nova no máximo uma vez por minuto. */
let lastCheck = 0;
export async function checkForUpdate(force = false) {
  if (!registration || !navigator.onLine || (!force && Date.now() - lastCheck < 60_000)) return;
  lastCheck = Date.now();
  await registration.update().catch(() => {});
}

/** Troca para a versão que já está baixada e recarrega. Os dados do aparelho não são tocados. */
export async function applyUpdate() {
  usePwa.setState({ updating: true });
  // Na primeira visita a página ainda não passa pelo Service Worker: a versão nova assume
  // sozinha, sem ficar esperando, e o aviso de troca nunca chega. Aí basta recarregar.
  const next = registration?.waiting;
  if (!next) return location.reload();
  if (!navigator.serviceWorker.controller)
    next.addEventListener('statechange', () => next.state === 'activated' && location.reload());
  await applyWaiting?.(true);
}

export async function askInstall(): Promise<boolean> {
  const { installPrompt } = usePwa.getState();
  if (!installPrompt) return false;
  await installPrompt.prompt();
  const { outcome } = await installPrompt.userChoice;
  usePwa.setState({ installPrompt: null });
  return outcome === 'accepted';
}

export function initPwa() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    usePwa.setState({ installPrompt: e as InstallPrompt });
  });
  addEventListener('appinstalled', () => usePwa.setState({ installed: true, installPrompt: null }));
  matchMedia('(display-mode: standalone)').addEventListener('change', () => usePwa.setState({ installed: standalone() }));
  addEventListener('online', () => {
    usePwa.setState({ online: true });
    void checkForUpdate();
  });
  addEventListener('offline', () => usePwa.setState({ online: false }));

  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
    usePwa.setState({ offline: 'indisponivel' });
    return;
  }

  applyWaiting = registerSW({
    immediate: true,
    onNeedRefresh: () => usePwa.setState({ updateReady: true }),
    onOfflineReady: () => void refreshOffline(),
    onRegisteredSW: (_url, reg) => {
      registration = reg;
      void refreshOffline().then((ok) => !ok && usePwa.setState({ offline: 'baixando' }));
    },
    onRegisterError: () => usePwa.setState({ offline: 'indisponivel' }),
  });

  void navigator.serviceWorker.ready.then(refreshOffline);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void checkForUpdate());
  setInterval(() => void checkForUpdate(), 60 * 60 * 1000);
}
