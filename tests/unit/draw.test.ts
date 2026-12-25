import { describe, expect, it } from 'vitest';
import { drawFresh, drawSpecial, maxImpostors, pushHistory, questionChain, recommendedImpostors, updateDrought } from '../../src/engine/draw';
import { deviceRng, seededRng, shuffle } from '../../src/engine/rng';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

describe('aleatoriedade', () => {
  it('o gerador do aparelho fica em [0, 1) e não é constante', () => {
    const v = Array.from({ length: 2000 }, deviceRng);
    expect(v.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(v.reduce((a, b) => a + b) / v.length).toBeCloseTo(0.5, 1);
  });

  it('embaralha sem viés de posição', () => {
    const rng = seededRng(3);
    const first = { a: 0, b: 0, c: 0, d: 0 };
    for (let i = 0; i < 20000; i++) first[shuffle(rng, ['a', 'b', 'c', 'd'] as const)[0]!]++;
    for (const n of Object.values(first)) expect(Math.abs(n - 5000)).toBeLessThan(250);
  });
});

describe('sorteio de papéis', () => {
  it('independente: todos têm a mesma chance', () => {
    const rng = seededRng(7);
    const count: Record<string, number> = {};
    for (let i = 0; i < 20000; i++) for (const id of drawSpecial(rng, ids(5), 1, false, { drought: { p0: 50 } })) count[id] = (count[id] ?? 0) + 1;
    for (const id of ids(5)) expect(Math.abs(count[id]! - 4000)).toBeLessThan(250);
  });

  it('nunca repete a mesma pessoa e respeita a quantidade', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 500; i++) {
      const out = drawSpecial(rng, ids(12), 4, i % 2 === 0, { drought: { p1: 9 } });
      expect(new Set(out).size).toBe(4);
    }
  });

  it('equilibrado: favorece quem está em jejum, sem garantir nem excluir ninguém', () => {
    const rng = seededRng(5);
    const count: Record<string, number> = {};
    const memory = { drought: { p0: 0, p1: 20, p2: 0, p3: 0 } };
    for (let i = 0; i < 10000; i++) for (const id of drawSpecial(rng, ids(4), 1, true, memory)) count[id] = (count[id] ?? 0) + 1;
    expect(count.p1! / 10000).toBeCloseTo(0.5, 1); // peso 3 contra 1+1+1
    for (const id of ['p0', 'p2', 'p3']) expect(count[id]!).toBeGreaterThan(1000);
  });

  it('equilibrado: em muitas partidas, os papéis se distribuem melhor', () => {
    const spread = (balanced: boolean) => {
      const rng = seededRng(11);
      let memory = { drought: {} };
      let longest = 0;
      const wait: Record<string, number> = {};
      for (let i = 0; i < 4000; i++) {
        const out = drawSpecial(rng, ids(6), 1, balanced, memory);
        memory = updateDrought(memory, ids(6), out);
        for (const id of ids(6)) longest = Math.max(longest, (wait[id] = out.includes(id) ? 0 : (wait[id] ?? 0) + 1));
      }
      return longest;
    };
    expect(spread(true)).toBeLessThan(spread(false));
  });

  it('limites e recomendação mantêm os impostores em minoria', () => {
    for (let n = 3; n <= 24; n++) {
      expect(maxImpostors(n)).toBeLessThan(n / 2);
      expect(recommendedImpostors(n)).toBeLessThanOrEqual(maxImpostors(n));
      expect(recommendedImpostors(n)).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('sorteio de conteúdo', () => {
  const pool = ids(10).map((id) => ({ id }));

  it('não repete enquanto houver novidade', () => {
    const rng = seededRng(2);
    let recent: string[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const x = drawFresh(rng, pool, recent);
      expect(seen.has(x.id)).toBe(false);
      seen.add(x.id);
      recent = pushHistory(recent, x.id);
    }
    // Esgotou: volta para a metade mais antiga, nunca para a última usada.
    const again = drawFresh(rng, pool, recent);
    expect(recent.slice(0, 5)).toContain(again.id);
  });
});

it('a cadeia de perguntas nunca faz alguém perguntar a si mesmo', () => {
  const rng = seededRng(9);
  for (let n = 3; n <= 24; n++) {
    const order = ids(n);
    const targets = questionChain(rng, order);
    expect(new Set(targets).size).toBe(n);
    order.forEach((id, i) => expect(targets[i]).not.toBe(id));
  }
});
