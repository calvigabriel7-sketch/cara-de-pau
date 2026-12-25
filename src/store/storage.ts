import { createJSONStorage, type PersistOptions, type StateStorage } from 'zustand/middleware';
import { APP } from '../config/app';

/**
 * Migrações por versão: a chave N transforma os dados salvos na versão N-1 em dados da
 * versão N. Nunca edite uma migração publicada; acrescente a próxima.
 */
export type Migrations = Record<number, (old: Record<string, unknown>) => Record<string, unknown>>;

export function runMigrations(data: unknown, from: number, to: number, migrations: Migrations): Record<string, unknown> {
  let state = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  for (let v = from + 1; v <= to; v++) state = migrations[v]?.(state) ?? state;
  return state;
}

/** localStorage que não derruba o app se estiver cheio, bloqueado ou com dados corrompidos. */
export const safeStorage: StateStorage = {
  getItem(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      try {
        JSON.parse(raw);
        return raw;
      } catch {
        // Guarda uma cópia do que não deu para ler antes de começar do zero.
        localStorage.setItem(`${key}:ilegivel`, raw);
        return null;
      }
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn('Não foi possível salvar no aparelho', e);
    }
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* armazenamento bloqueado */
    }
  },
};

export function persisted<S extends object, P extends object>(
  name: string,
  version: number,
  migrations: Migrations,
  partialize: (s: S) => P,
): PersistOptions<S, P> {
  return {
    name: `${APP.storagePrefix}:${name}`,
    version,
    storage: createJSONStorage(() => safeStorage) as PersistOptions<S, P>['storage'],
    partialize,
    migrate: (old, from) => runMigrations(old, from, version, migrations) as unknown as P,
  };
}

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export function askForDurableStorage() {
  void navigator.storage?.persist?.().catch(() => {});
}
