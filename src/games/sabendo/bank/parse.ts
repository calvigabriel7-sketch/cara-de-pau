import type { Level, Question } from '../types';

const LEVEL: Record<string, Level> = { f: 'facil', m: 'medio', d: 'dificil', e: 'especialista' };

/** Identificador curto que nasce do enunciado: não muda se a pergunta trocar de lugar no arquivo. */
export function questionId(text: string): string {
  let h = 0x811c9dc5;
  for (const c of text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return (h >>> 0).toString(36).padStart(7, '0');
}

/**
 * Formato dos arquivos:
 *   # comentário
 *   > categoria
 *   nível|pergunta|resposta certa|errada|errada|errada|por quê
 * Nível: f, m, d ou e. Uma última coluna `data` marca pergunta que depende da época, e aí o
 * enunciado precisa dizer qual; `fonte` marca a que foi comparada com uma fonte.
 */
export function parseBank(data: string): Question[] {
  let cat = '';
  return data.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).flatMap((line) => {
    if (line.startsWith('>')) {
      cat = line.slice(1).trim();
      return [];
    }
    const [lvl = '', text = '', a = '', b = '', c = '', d = '', why = '', ...marks] = line.split('|').map((x) => x.trim());
    const level = LEVEL[lvl];
    if (!cat || !level || !text || !a || !b || !c || !d || !why || marks.some((m) => m !== 'data' && m !== 'fonte')) throw new Error(`Linha inválida em ${cat || 'sabendo'}: ${line}`);
    return [{ id: questionId(text), cat, level, text, options: [a, b, c, d], why, check: { by: marks.includes('fonte') ? 'fonte' : 'as cegas', ...(marks.includes('data') ? { dated: true as const } : {}) } }];
  });
}
