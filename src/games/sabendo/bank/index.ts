/** Junta e lê o banco. Só entra na memória quando alguém abre o jogo. */
import { parseBank } from './parse';

const files = import.meta.glob<string>('./*.txt', { query: '?raw', import: 'default', eager: true });

export const QUESTIONS = Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).flatMap(([, data]) => parseBank(data));
export const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
