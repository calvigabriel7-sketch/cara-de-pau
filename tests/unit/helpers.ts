import { buildSource, DEFAULT_CATEGORIES } from '../../src/content';
import type { ContentSource } from '../../src/engine/content-types';
import { createMatch, type MatchInput } from '../../src/engine/match';
import { resolveOptions } from '../../src/engine/options';
import { seededRng } from '../../src/engine/rng';
import type { MatchOptions, ModeId, Player } from '../../src/engine/types';

export const SOURCE: ContentSource = buildSource(DEFAULT_CATEGORIES, [], false);
export const people = (n: number): Player[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Pessoa ${i}`, avatar: i }));

export function make(mode: ModeId, n: number, options: Partial<MatchOptions> = {}, seed = 1, extra: Partial<MatchInput> = {}) {
  const rng = seededRng(seed);
  const { match, special } = createMatch({
    mode,
    players: people(n),
    number: 1,
    // As opções do teste entram como preferências do modo; o que o modo força continua valendo.
    optionsFor: (id) => resolveOptions(id, {}, { [id]: options }),
    source: SOURCE,
    recent: [],
    memory: { drought: {} },
    rng,
    ...extra,
  });
  return { match, special, rng };
}
