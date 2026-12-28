/** Fim de jogo: colocação, destaques e números de cada um. */
import type { Id } from '../../engine/types';
import { list, plural } from '../engine-kit';
import type { GameOutcome, QuizLine } from '../types';
import { card } from './card';
import { sideOf, type Rules, type Verdict } from './core';
import { rate } from './score';
import { LEVELS, type SabendoState } from './types';

/** Marca o fim. Quem monta o resultado é `engine.ts`, com as regras da modalidade. */
export const end = (g: SabendoState): SabendoState => ({ ...g, stage: 'resultado', clock: null, talking: false });

/** Modalidades por pontos. Vence quem tem mais, se passou do zero; quem saiu do jogo fica depois de quem ficou. */
export function byScore(g: SabendoState, t: { one: string; many: string; nobody: [string, string]; facts?: (id: Id) => string[]; tie?: (id: Id) => number }): Verdict {
  const ids = g.sides.map((s) => s.id);
  // Quem saiu fica atrás de quem ficou; o critério de desempate só separa quem tem os mesmos pontos.
  const stay = (id: Id) => g.outAt[id] ?? Number.MAX_SAFE_INTEGER;
  const order = (a: Id, b: Id) => g.score[b]! - g.score[a]! || stay(b) - stay(a) || (t.tie?.(b) ?? 0) - (t.tie?.(a) ?? 0);
  const places: Id[][] = [];
  for (const id of [...ids].sort(order)) {
    const last = places.at(-1);
    if (last && order(last[0]!, id) === 0) last.push(id);
    else places.push([id]);
  }
  const best = g.score[places[0]![0]!]!;
  if (best <= 0) return { title: t.nobody[0], reason: t.nobody[1], truth: 'ninguém pontuou', tone: 'queda', places: [], champions: [], points: g.score };
  const champions = places[0]!;
  const many = champions.length > 1;
  const names = list(champions.map((id) => sideOf(g, id).name));
  const second = places[1] && g.score[places[1][0]!]!;
  return {
    title: many ? t.many : t.one, reason: many ? `${names} terminaram com ${plural(best, 'ponto', 'pontos')} cada.` : `${names} fez ${plural(best, 'ponto', 'pontos')}${second !== undefined && second > 0 ? `, contra ${second} do segundo lugar` : ''}.`,
    truth: `${names} com ${plural(best, 'ponto', 'pontos')}`, tone: 'vitoria', places, champions, points: g.score, facts: many ? [] : (t.facts?.(champions[0]!) ?? []),
  };
}

const secs = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',').replace(',0', '')} s`;
export const pace = (g: SabendoState, id: Id): string | null => { const t = g.tally[id]!; return t.asked ? secs(t.ms / t.asked) : null; };

/** Melhor categoria: pelo menos duas perguntas e mais da metade certa. */
export function strongest(g: SabendoState, id: Id): { cat: string; right: number; asked: number } | null {
  const best = Object.entries(g.tally[id]!.cats).map(([cat, [asked, right]]) => ({ cat, asked, right })).filter((c) => c.asked >= 2 && c.right * 2 > c.asked)
    .sort((a, b) => b.right / b.asked - a.right / a.asked || b.right - a.right)[0];
  return best ?? null;
}
/** As mais difíceis entre as que ninguém acertou. */
export const hardest = (g: SabendoState, n = 3) => [...g.missed].sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level)).slice(0, n);

function facts(g: SabendoState, catName: (cat: string) => string): string[] {
  const out: string[] = [];
  const ids = g.sides.map((s) => s.id).filter((id) => g.tally[id]!.asked >= 2);
  // Todos os que chegaram na melhor marca. Com muita gente igual, não é destaque de ninguém.
  const top = (mark: (id: Id) => number, least: number) => {
    const best = Math.max(0, ...ids.map(mark));
    const who = ids.filter((id) => mark(id) === best);
    return best >= least && who.length <= 2 && who.length < g.sides.length ? { best, many: who.length > 1, names: list(who.map((id) => sideOf(g, id).name)) } : null;
  };
  const sharp = top((id) => rate(g.tally[id]!), 1);
  if (sharp) out.push(`Melhor pontaria: ${sharp.names}, com ${sharp.best}% de acerto.`);
  const row = top((id) => g.tally[id]!.best, 3);
  if (row) out.push(`${row.names} ${row.many ? 'acertaram' : 'acertou'} ${row.best} seguidas.`);
  const cats = ids.flatMap((id) => { const c = strongest(g, id); return c && c.right >= 2 ? [{ id, ...c }] : []; }).sort((a, b) => b.right - a.right)[0];
  if (cats) out.push(`${sideOf(g, cats.id).name} mandou bem em ${catName(cats.cat)}: ${cats.right} de ${cats.asked}.`);
  return out;
}

export function outcomeOf(g: SabendoState, rules: Rules, catName: (cat: string) => string): GameOutcome {
  const v = rules.verdict(g);
  const members = (ids: readonly Id[]) => ids.flatMap((id) => sideOf(g, id).members);
  const points: Record<Id, number> = {};
  for (const s of g.sides) for (const m of s.members) points[m] = v.points[s.id]!;
  // Só entra nas estatísticas de cada pessoa o que ela respondeu sozinha.
  const quiz: Record<Id, QuizLine> = {};
  if (g.mode !== 'equipes') for (const s of g.sides) { const t = g.tally[s.id]!; if (t.asked) quiz[s.id] = { asked: t.asked, right: t.right, ms: t.ms, cats: t.cats }; }
  return {
    title: v.title, reason: v.reason, tone: v.tone, truth: v.truth, winners: members(v.champions), ranking: v.places.map(members), points,
    highlights: [...(v.facts ?? []), ...facts(g, catName)], quiz, variant: card.variants!.find((x) => x.id === g.mode)!.name,
  };
}
