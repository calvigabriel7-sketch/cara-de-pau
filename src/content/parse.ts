import type { WordEntry } from '../engine/content-types';
import type { Difficulty } from '../engine/types';

export interface RawCategory {
  id: string;
  name: string;
  adult?: boolean;
  forbidden: string[];
  data: string;
}

export const DIFF: Record<string, Difficulty> = { f: 'facil', m: 'medio', d: 'dificil' };

export const slug = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseCategory(raw: RawCategory): WordEntry[] {
  let vaga = '';
  const out: WordEntry[] = [];
  for (const line of raw.data.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('>')) {
      vaga = line.slice(1).trim();
      continue;
    }
    const [word, d, alt, media, especifica] = line.split('|').map((x) => x.trim());
    if (!word || !d || !(d in DIFF) || !media || !especifica) throw new Error(`Linha inválida em ${raw.id}: ${line}`);
    out.push({
      id: `${raw.id}/${slug(word)}`,
      word,
      category: raw.name,
      categoryId: raw.id,
      difficulty: DIFF[d]!,
      group: vaga,
      ...(alt ? { alt } : {}),
      clues: { vaga, media, especifica },
      adult: raw.adult ?? false,
      forbidden: raw.forbidden,
    });
  }
  return out;
}
