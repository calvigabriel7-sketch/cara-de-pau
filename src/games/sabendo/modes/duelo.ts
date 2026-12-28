import type { Id } from '../../../engine/types';
import { allFights, nextPhase, nowFight, standings, table } from '../bracket';
import { planAt, sideOf, upTo, type Rules } from '../core';
import { seriesOf } from '../card';
import { levelFor, pickCat } from '../draw';
import type { Fight, SabendoState } from '../types';
import { end } from '../verdict';

const count = (h: boolean[]) => h.filter(Boolean).length;
export const fightScore = (f: Fight): [number, number] => [count(f.hits[0]), count(f.hits[1])];
/** Passou do tamanho combinado: agora é até alguém errar sozinho. */
export const isSudden = (g: SabendoState, f: Fight) => f.hits[0].length >= seriesOf(g.options) && f.hits[0].length === f.hits[1].length && !f.winner;

/** Quem já não pode ser alcançado, ou quem saiu na frente depois das perguntas combinadas. */
function decided(f: Fight, best: number): Id | null {
  const [a, b] = fightScore(f);
  const n = f.hits[0].length;
  if (n !== f.hits[1].length || a === b) return null;
  return Math.abs(a - b) > Math.max(0, best - n) ? (a > b ? f.a : f.b) : null;
}
/** Quem responde agora. Os dois se alternam em começar. */
export function duelist(f: Fight): Id {
  const [x, y] = [f.hits[0].length, f.hits[1].length];
  if (x !== y) return x < y ? f.a : f.b;
  return x % 2 ? f.b : f.a;
}
/** Rodada nova do duelo: uma categoria e um nível para os dois. */
function pair(g: SabendoState, stage: SabendoState['stage']): SabendoState {
  const f = nowFight(g.bracket!)!;
  const [cat, next] = pickCat(g, planAt(g, f.hits[0].length), 2);
  const level = levelFor(next, planAt(g, f.hits[0].length), 2, cat);
  return seat(upTo({ ...next, round: f.hits[0].length + 1 }, level, cat, stage), duelist(f));
}
const seat = (g: SabendoState, id: Id): SabendoState => ({ ...g, turn: g.order.indexOf(id) });

export const duelo: Rules = {
  open: (g) => pair(g, 'chave'),
  judge: (g) => {
    const b = g.bracket!;
    const f = nowFight(b)!;
    const q = g.q!;
    const i = q.by === f.a ? 0 : 1;
    const hits = f.hits.map((h, k) => (k === i ? [...h, q.result === 'certo'] : h)) as Fight['hits'];
    const now: Fight = { ...f, hits };
    const winner = decided(now, seriesOf(g.options));
    const phases = b.phases.map((p, k) => (k === b.phases.length - 1 ? p.map((x) => (x === f ? { ...now, winner } : x)) : p));
    return { ...g, bracket: { ...b, phases }, score: winner ? { ...g.score, [winner]: g.score[winner]! + 1 } : g.score };
  },
  next: (g) => {
    const b = g.bracket!;
    const f = nowFight(b);
    // Mesmo duelo: falta o outro responder, ou começa outra rodada.
    if (f && f.hits[0].length + f.hits[1].length > 0) return f.hits[0].length !== f.hits[1].length ? seat(upTo(g, g.up.level, g.up.cat), duelist(f)) : pair(g, 'vez');
    if (f) return pair(g, 'chave');
    const bracket = nextPhase(b, g.order, g.options.cup);
    return bracket ? pair({ ...g, bracket }, 'chave') : end(g);
  },
  verdict: (g) => {
    const b = g.bracket!;
    const places = standings(b, g.order, g.options.cup);
    const champion = places[0]![0]!;
    const name = sideOf(g, champion).name;
    const last = allFights(b).at(-1)!;
    const rival = sideOf(g, last.a === champion ? last.b : last.a).name;
    const [x, y] = fightScore(last);
    const line = `${Math.max(x, y)} a ${Math.min(x, y)}`;
    const league = g.options.cup === 'todos' && g.order.length > 2 && !b.playoff;
    const first = league ? table(b, g.order)[0]! : null;
    return {
      title: g.order.length === 2 ? 'Venceu o duelo' : 'Dono da arena',
      reason: first ? `${name} venceu ${first.won} de ${first.played} duelos.` : `${name} fez ${line} em ${rival}${g.order.length > 2 ? ' no último duelo' : ''}.`,
      truth: first ? `${name} venceu ${first.won} de ${first.played}` : `${name} ${line} ${rival}`,
      tone: 'vitoria', places, champions: [champion], points: g.score,
    };
  },
};
