import type { WordEntry } from '../engine/content-types';
import { deviceRng, uid } from '../engine/rng';

export interface CustomWord {
  id: string;
  word: string;
  clue?: string;
  alt?: string;
}

export interface CustomCategory {
  id: string;
  name: string;
  words: CustomWord[];
}

/** Palavras do usuário no formato do motor. A pista única vale para todos os níveis. */
export const customWords = (c: CustomCategory): WordEntry[] =>
  c.words.map((w) => ({
    id: `${c.id}/${w.id}`,
    word: w.word,
    category: c.name,
    categoryId: c.id,
    difficulty: 'livre',
    group: c.id,
    ...(w.alt ? { alt: w.alt } : {}),
    clues: w.clue ? { vaga: w.clue, media: w.clue, especifica: w.clue } : {},
    adult: false,
    forbidden: [],
  }));

const FORMAT = 'categorias-personalizadas';
const LIMITS = { name: 40, text: 60, words: 500, categories: 100 };

export const exportCategories = (list: CustomCategory[]): string =>
  JSON.stringify({ formato: FORMAT, versao: 1, categorias: list.map((c) => ({ nome: c.name, palavras: c.words.map((w) => ({ palavra: w.word, ...(w.clue ? { pista: w.clue } : {}), ...(w.alt ? { parecida: w.alt } : {}) })) })) }, null, 2);

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Lê um arquivo exportado. Lança erro com mensagem para o usuário se não servir. */
export function importCategories(json: string): CustomCategory[] {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('O arquivo não é um JSON válido.');
  }
  const obj = data as { formato?: unknown; categorias?: unknown };
  if (!obj || obj.formato !== FORMAT || !Array.isArray(obj.categorias)) throw new Error('Este arquivo não é uma exportação de categorias deste jogo.');
  const out = obj.categorias.slice(0, LIMITS.categories).flatMap((raw): CustomCategory[] => {
    const c = raw as { nome?: unknown; palavras?: unknown };
    const name = text(c?.nome, LIMITS.name);
    if (!name || !Array.isArray(c.palavras)) return [];
    const seen = new Set<string>();
    const words = c.palavras.slice(0, LIMITS.words).flatMap((rw): CustomWord[] => {
      const w = rw as { palavra?: unknown; pista?: unknown; parecida?: unknown };
      const word = text(w?.palavra, LIMITS.text);
      if (!word || seen.has(word.toLowerCase())) return [];
      seen.add(word.toLowerCase());
      const clue = text(w.pista, LIMITS.text);
      const alt = text(w.parecida, LIMITS.text);
      return [{ id: uid(deviceRng), word, ...(clue ? { clue } : {}), ...(alt && alt.toLowerCase() !== word.toLowerCase() ? { alt } : {}) }];
    });
    return [{ id: `custom-${uid(deviceRng)}`, name, words }];
  });
  if (out.length === 0) throw new Error('Nenhuma categoria encontrada no arquivo.');
  return out;
}

/** Aceita várias palavras de uma vez. Cada linha pode ser "palavra | pista | parecida". */
export function parseWordLines(input: string): Omit<CustomWord, 'id'>[] {
  const lines = input.includes('|') ? input.split('\n') : input.split(/[\n,;]/);
  return lines.flatMap((line) => {
    const [word, clue, alt] = line.split('|').map((x) => x.trim().slice(0, LIMITS.text));
    return word ? [{ word, ...(clue ? { clue } : {}), ...(alt ? { alt } : {}) }] : [];
  });
}
