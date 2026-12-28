import { create } from 'zustand';
import type { GameId, PlayId } from '../games/types';

export type Route =
  | { name: 'inicio' }
  /** Ficha de um jogo: regras, antes de qualquer cadastro. */
  | { name: 'modo'; mode: PlayId; variant?: string }
  /** Quem joga. Com `next`, o botão segue para a preparação desse jogo. */
  | { name: 'jogadores'; next?: PlayId }
  /** Turma e configurações, logo antes de começar. */
  | { name: 'preparar'; mode: PlayId }
  | { name: 'proprios'; game: GameId }
  /** Escrever ou corrigir uma pergunta. Sem `id`, uma nova. */
  | { name: 'pergunta'; id?: string }
  | { name: 'categorias' }
  | { name: 'categoria'; id: string }
  | { name: 'placar' }
  | { name: 'ajustes' }
  | { name: 'instalar' }
  | { name: 'partida' }
  | { name: 'jogo' };

interface NavState {
  stack: Route[];
  /** Sentido da última navegação, para a animação. */
  dir: 1 | -1;
  go: (r: Route) => void;
  replace: (r: Route) => void;
  back: () => void;
  home: () => void;
  /** Volta ao início e abre uma tela a partir dele, descartando o caminho anterior. */
  reset: (r: Route) => void;
}

/**
 * Pilha de telas própria, sem URL: funciona igual no navegador, no app instalado e em um
 * WebView. O histórico do navegador só serve para o botão Voltar do Android.
 */
export const useNav = create<NavState>()((set, get) => ({
  stack: [{ name: 'inicio' }],
  dir: 1,
  go: (r) => {
    history.pushState({ depth: get().stack.length + 1 }, '');
    set((s) => ({ stack: [...s.stack, r], dir: 1 }));
  },
  replace: (r) => set((s) => ({ stack: [...s.stack.slice(0, -1), r], dir: 1 })),
  back: () => {
    if (get().stack.length > 1) history.back();
  },
  home: () => rewind(get().stack.length - 1, () => set({ stack: [{ name: 'inicio' }], dir: -1 })),
  reset: (r) => {
    if (get().stack.length === 1) return get().go(r);
    rewind(get().stack.length - 2, () => set({ stack: [{ name: 'inicio' }, r], dir: 1 }));
  },
}));

/** Troca a pilha e devolve ao navegador as entradas de histórico que sobraram. */
function rewind(extra: number, change: () => void) {
  change();
  if (extra <= 0) return;
  skip = true;
  history.go(-extra);
}

let skip = false;
/** Telas que tratam o Voltar por conta própria (partida em andamento, folha aberta). */
const guards: (() => boolean)[] = [];

/** Registra um interceptador do Voltar. Devolve a função que o remove. */
export function guardBack(fn: () => boolean) {
  guards.push(fn);
  return () => {
    const i = guards.indexOf(fn);
    if (i >= 0) guards.splice(i, 1);
  };
}

export function initNav() {
  addEventListener('popstate', () => {
    if (skip) {
      skip = false;
      return;
    }
    const guard = guards.at(-1);
    if (guard?.()) {
      // Alguém tratou: devolve a entrada consumida para o próximo Voltar funcionar.
      history.pushState({}, '');
      return;
    }
    useNav.setState((s) => (s.stack.length > 1 ? { stack: s.stack.slice(0, -1), dir: -1 } : s));
  });
}

export const useRoute = () => useNav((s) => s.stack.at(-1)!);
