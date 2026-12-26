/** Ferramentas para jogar partidas inteiras dos jogos novos com escolhas aleatórias. */
import type { Control, OptionMeta, OptionValue } from '../../src/engine/option-types';
import { pick, randInt, seededRng, shuffle, type Rng } from '../../src/engine/rng';
import type { Player } from '../../src/engine/types';
import { GAMES } from '../../src/games/catalog';
import { OWN_PACK, type AnyCard, type CustomItem, type GameId, type GameState, type Setup } from '../../src/games/types';

export const NOW = 1_000_000;
export const crowd = (n: number): Player[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Pessoa ${i}`, avatar: i }));

export function must(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(what);
}

export const setup = <O extends object>(id: GameId, n: number, options: Partial<O> = {}, seed = 1, extra: Partial<Setup<O>> = {}): Setup<O> => ({
  players: crowd(n), options: { ...(GAMES[id].defaults as unknown as O), ...options }, number: 1, recent: [], custom: [], adult: false, rng: seededRng(seed), ...extra,
});

/** Valor sorteado entre os que a tela permite escolher. */
function value(c: Control<object>, card: AnyCard, o: object, n: number, rng: Rng): OptionValue {
  const bound = (b: number | ((o: object, n: number) => number)) => (typeof b === 'function' ? b(o, n) : b);
  switch (c.type) {
    case 'toggle': return rng() < 0.5;
    case 'choice': return pick(rng, c.choices)[0];
    case 'stepper': return randInt(rng, bound(c.min), bound(c.max));
    case 'duration': return pick(rng, [...c.presets, c.max]);
    case 'multi': return shuffle(rng, c.choices.map(([v]) => v)).slice(0, randInt(rng, 1, c.choices.length));
    case 'packs': { const all = card.packs!.filter((p) => !p.adult).map((p) => p.id); return [...shuffle(rng, all).slice(0, randInt(rng, 1, all.length)), OWN_PACK]; }
  }
}

/** Qualquer combinação de regras que alguém conseguiria montar na tela. */
export function anyOptions<O extends object>(id: GameId, n: number, rng: Rng): O {
  const card = GAMES[id];
  let o = { ...card.defaults } as Record<string, OptionValue>;
  for (const [k, meta] of Object.entries(card.options as unknown as Record<string, OptionMeta<object>>)) if (rng() < 0.7) o = { ...o, [k]: value(meta.control, card, o, n, rng) };
  return o as O;
}

/** O que precisa ser verdade em qualquer resultado, de qualquer jogo. */
export function checkEnd(g: GameState): void {
  must(g.stage === 'resultado' && g.outcome !== null, 'terminou sem resultado');
  const o = g.outcome!;
  const ids = g.players.map((p) => p.id);
  must(!!o.title && !!o.reason && !!o.truth, 'texto do resultado');
  const text = JSON.stringify([o.title, o.reason, o.truth, o.highlights]);
  must(!/undefined|null|NaN|\{nome\}|\{outro\}/.test(text), `texto quebrado: ${text}`);
  must(o.winners.every((id) => ids.includes(id)) && new Set(o.winners).size === o.winners.length, 'vencedores');
  const flat = o.ranking.flat();
  must(new Set(flat).size === flat.length && flat.every((id) => ids.includes(id)), 'colocação repetida');
  must(flat.length === 0 || flat.length === ids.length - (o.bench?.length ?? 0), 'colocação incompleta');
  if (o.ranking.length) must(o.winners.every((id) => o.ranking[0]!.includes(id)), 'vencedor fora do primeiro lugar');
  must(new Set(g.used).size === g.used.length, 'conteúdo repetido na mesma partida');
}

export const resaved = <S>(g: S): S => JSON.parse(JSON.stringify(g)) as S;

/** Roda muitas partidas e diz qual semente quebrou. */
export function runMany(id: GameId, matches: number, one: (n: number, seed: number, rng: Rng) => void): number {
  for (let seed = 0; seed < matches; seed++) {
    const rng = seededRng(seed * 7919 + 13);
    const n = randInt(rng, GAMES[id].min, GAMES[id].max);
    try {
      one(n, seed, rng);
    } catch (e) {
      throw new Error(`${id}, ${n} pessoas, semente ${seed}: ${(e as Error).message}`, { cause: e });
    }
  }
  return matches;
}

export const custom = (kind: string, ...texts: string[]): CustomItem[] => texts.map((text, i) => ({ id: `t${i}`, kind, text }));
