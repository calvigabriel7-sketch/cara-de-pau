import { DIFF, slug } from '../content/parse';
import type { Difficulty } from '../engine/types';
import type { Card } from './engine-kit';

/**
 * Lê conteúdo no formato comum dos jogos:
 *   > pacote            abre um pacote
 *   texto|f             uma carta por linha; f, m ou d é a dificuldade ou o nível
 * Sem nível, vale `f`. Colunas a mais são devolvidas em `rest`.
 */
export function parseCards(game: string, data: string): (Card & { rest: string[] })[] {
  let pack = '';
  return data.split('\n').map((l) => l.trim()).filter(Boolean).flatMap((line) => {
    if (line.startsWith('>')) {
      pack = line.slice(1).trim();
      return [];
    }
    const [text, level = 'f', ...rest] = line.split('|').map((x) => x.trim());
    if (!pack || !text || !(level in DIFF)) throw new Error(`Linha inválida em ${game}: ${line}`);
    return [{ id: `${game}/${slug(text).slice(0, 70)}`, pack, text, level: DIFF[level] as Difficulty, rest }];
  });
}
