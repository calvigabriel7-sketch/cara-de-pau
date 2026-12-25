/** Fonte de aleatoriedade: devolve um número em [0, 1). */
export type Rng = () => number;

/** Aleatoriedade criptográfica do aparelho. */
export const deviceRng: Rng = () => {
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  // 53 bits, a precisão inteira de um double.
  return (buf[0]! * 2 ** 21 + (buf[1]! >>> 11)) / 2 ** 53;
};

/** Gerador com semente, para testes reproduzíveis (mulberry32). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

export function pick<T>(rng: Rng, list: readonly T[]): T {
  if (list.length === 0) throw new Error('Sorteio em lista vazia');
  return list[Math.floor(rng() * list.length)]!;
}

export function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export const sample = <T>(rng: Rng, list: readonly T[], n: number) => shuffle(rng, list).slice(0, n);

export function uid(rng: Rng = deviceRng): string {
  return Math.floor(rng() * 36 ** 8).toString(36).padStart(8, '0');
}
