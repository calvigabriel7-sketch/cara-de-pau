/** Perguntas que a turma escreveu, guardadas no aparelho no formato de conteúdo próprio. */
import type { CustomItem } from '../types';
import { LEVELS, type Level, type Question } from './types';

/** Categoria criada pela turma: `own-` e o nome simplificado. */
export interface OwnQuestion {
  text: string;
  options: [string, string, string, string];
  cat: string;
  /** Nome da categoria, quando é da turma. */
  catName: string;
  level: Level;
  why: string;
}

export const OWN_KIND = 'pergunta';
export const LIMITS = { text: 140, option: 44, why: 180, cat: 24 };

const squash = (t: string) => t.trim().replace(/\s+/g, ' ');
const plain = (t: string) => squash(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const ownCat = (name: string) => `own-${plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

/** O que falta para a pergunta entrar no sorteio, ou `null`. */
export function flaw(q: OwnQuestion): string | null {
  if (squash(q.text).length < 5) return 'Escreva a pergunta.';
  if (squash(q.text).length > LIMITS.text) return `A pergunta passou de ${LIMITS.text} letras.`;
  if (q.options.length !== 4 || q.options.some((o) => !squash(o))) return 'Preencha as quatro respostas.';
  if (q.options.some((o) => squash(o).length > LIMITS.option)) return `Cada resposta tem até ${LIMITS.option} letras.`;
  if (new Set(q.options.map(plain)).size !== 4) return 'Há duas respostas iguais.';
  if (!q.cat || (q.cat.startsWith('own-') && (q.cat === 'own-' || !squash(q.catName)))) return 'Escolha a categoria.';
  if (squash(q.catName).length > LIMITS.cat) return `O nome da categoria tem até ${LIMITS.cat} letras.`;
  if (!LEVELS.includes(q.level)) return 'Escolha a dificuldade.';
  if (squash(q.why).length > LIMITS.why) return `A explicação passou de ${LIMITS.why} letras.`;
  return null;
}

export const tidy = (q: OwnQuestion): OwnQuestion => ({ ...q, text: squash(q.text), options: q.options.map(squash) as OwnQuestion['options'], catName: squash(q.catName), why: squash(q.why) });
export const pack = (q: OwnQuestion): string => JSON.stringify(tidy(q));

/** Lê uma pergunta guardada ou importada. Qualquer coisa fora do formato vira `null`. */
export function unpack(text: string): OwnQuestion | null {
  try {
    const q = JSON.parse(text) as Partial<OwnQuestion>;
    const str = (x: unknown) => (typeof x === 'string' ? x : '');
    const own: OwnQuestion = {
      text: str(q.text), options: (Array.isArray(q.options) ? q.options.map(str) : []) as unknown as OwnQuestion['options'],
      cat: str(q.cat), catName: str(q.catName), level: q.level as Level, why: str(q.why),
    };
    return flaw(own) ? null : tidy(own);
  } catch {
    return null;
  }
}

export const fromOwn = (items: readonly CustomItem[]): Question[] =>
  items.filter((x) => x.kind === OWN_KIND).flatMap((x) => {
    const q = unpack(x.text);
    return q ? [{ id: `t-${x.id}`, cat: q.cat, level: q.level, text: q.text, options: q.options, why: q.why, ...(q.cat.startsWith('own-') ? { catName: q.catName } : {}), check: { by: 'turma' as const } }] : [];
  });

/** Categorias da turma, sem repetir, com quantas perguntas há em cada uma. */
export function ownCats(items: readonly CustomItem[]): { id: string; name: string; count: number }[] {
  const cats = new Map<string, { id: string; name: string; count: number }>();
  for (const x of items) {
    const q = x.kind === OWN_KIND ? unpack(x.text) : null;
    if (!q?.cat.startsWith('own-')) continue;
    const c = cats.get(q.cat) ?? { id: q.cat, name: q.catName, count: 0 };
    cats.set(q.cat, { ...c, count: c.count + 1 });
  }
  return [...cats.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

// ── Levar para outro aparelho ───────────────────────────────────────────────

const FILE = 'cara-de-pau/perguntas';
export const toFile = (items: readonly CustomItem[]): string =>
  JSON.stringify({ tipo: FILE, versao: 1, perguntas: items.flatMap((x) => { const q = x.kind === OWN_KIND ? unpack(x.text) : null; return q ? [q] : []; }) }, null, 1);

/**
 * Lê um arquivo exportado daqui, ou uma lista em texto: uma pergunta por linha, com `;` ou tabulação
 * entre pergunta, certa, três erradas, categoria, dificuldade e explicação. `bad` conta o que não deu para ler.
 */
export function fromFile(input: string): { good: OwnQuestion[]; bad: number } {
  const raw = input.replace(/^\uFEFF/, '').trim();
  if (!raw) return { good: [], bad: 0 };
  if (raw.startsWith('{') || raw.startsWith('[')) {
    try {
      const data = JSON.parse(raw) as { perguntas?: unknown[] } | unknown[];
      const list = Array.isArray(data) ? data : Array.isArray(data.perguntas) ? data.perguntas : [];
      const good = list.flatMap((x) => { const q = unpack(JSON.stringify(x)); return q ? [q] : []; });
      return { good, bad: list.length - good.length };
    } catch {
      return { good: [], bad: 1 };
    }
  }
  const level = (t: string | undefined): Level => LEVELS.find((l) => t && l.startsWith(plain(t).slice(0, 3))) ?? 'medio';
  const good: OwnQuestion[] = [];
  let bad = 0;
  for (const line of raw.split(/\r?\n/).filter((l) => l.trim())) {
    const [text = '', a = '', b = '', c = '', d = '', cat = '', lvl, why = ''] = line.split(line.includes('\t') ? '\t' : ';').map(squash);
    const name = cat || 'Da turma';
    const q: OwnQuestion = { text, options: [a, b, c, d], cat: ownCat(name), catName: name, level: level(lvl), why };
    if (flaw(q)) bad++;
    else good.push(tidy(q));
  }
  return { good, bad };
}
