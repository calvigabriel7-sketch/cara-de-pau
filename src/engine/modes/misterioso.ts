import type { ContentSource, WordEntry } from '../content-types';
import { drawFresh, drawSpecial, maxImpostors } from '../draw';
import { pick, randInt, shuffle } from '../rng';
import { EVERYBODY, NOBODY, type Id, type Match, type MatchOptions, type Outcome, type Scenario } from '../types';
import type { ModeDefinition } from './definition';
import { BLIND } from './invisivel';
import { drawPair, FLOW_OPTIONS, NO_PAIRS, pairPool, seat, TABLE_OPTIONS, wordContent } from './shared';

/** Categorias com palavras distintas suficientes para dar uma a cada pessoa. */
function bigCategories(s: ContentSource, players: number): Set<string> {
  const words = new Map<string, Set<string>>();
  for (const w of s.words) words.set(w.categoryId, (words.get(w.categoryId) ?? new Set()).add(w.word));
  return new Set([...words].filter(([, set]) => set.size >= players).map(([id]) => id));
}

export function possibleScenarios(s: ContentSource, o: Pick<MatchOptions, 'scenarios'>, players: number): Scenario[] {
  const max = maxImpostors(players);
  return o.scenarios.filter((x) =>
    x === 'dois' ? max >= 2 : x === 'varios' ? max >= 3 : x === 'todos' ? bigCategories(s, players).size > 0 : true,
  );
}

function relatedWords(ctx: { source: ContentSource; rng: () => number }, w: WordEntry, n: number): string[] {
  const same = ctx.source.words.filter((x) => x.categoryId === w.categoryId && x.word !== w.word);
  const near = shuffle(ctx.rng, same.filter((x) => x.group === w.group));
  const far = shuffle(ctx.rng, same.filter((x) => x.group !== w.group));
  return [w.word, ...new Set([...near, ...far].map((x) => x.word))].slice(0, n);
}

function judge(m: Match): Outcome {
  const last = m.log.at(-1)!;
  const decided = last.tally?.decided ?? [];
  const names = (ids: Id[]) => m.seats.filter((s) => ids.includes(s.player.id)).map((s) => s.player.name).join(', ');
  const all = m.seats.map((s) => s.player.id);
  const odd = m.seats.filter((s) => s.role !== 'comum').map((s) => s.player.id);
  const digital = m.options.voting === 'digital';
  const points: Record<Id, number> = {};

  if (m.scenario === 'nenhum' || m.scenario === 'todos') {
    const answer = m.scenario === 'nenhum' ? NOBODY : EVERYBODY;
    const winners = digital ? all.filter((id) => last.ballots[id]?.[0] === answer) : decided[0] === answer ? all : [];
    for (const id of winners) points[id] = 4;
    const what = m.scenario === 'nenhum' ? 'Não havia impostor nenhum.' : 'Todos eram impostores: cada um tinha uma palavra diferente.';
    return {
      winner: winners.length ? 'individual' : 'ninguem',
      title: winners.length ? (winners.length === all.length ? 'A roda sacou tudo' : 'Paranoia vencida') : m.scenario === 'nenhum' ? 'Paranoia pura' : 'Ninguém era de confiança',
      reason: winners.length ? `${what} ${winners.length === all.length ? 'Todos perceberam.' : `Só perceberam: ${names(winners)}.`}` : `${what} Ninguém percebeu.`,
      winners, points, highlights: [],
    };
  }

  const accused = decided.filter((d) => !d.startsWith('#'));
  const caught = m.options.multiAccuse
    ? accused.length === odd.length && accused.every((id) => odd.includes(id))
    : accused.length > 0 && odd.includes(accused[0]!);
  const winners = caught ? all.filter((id) => !odd.includes(id)) : odd;
  for (const id of winners) points[id] = caught ? 2 : 4;
  if (caught && digital) for (const id of winners) if (last.ballots[id]?.some((t) => odd.includes(t))) points[id]! += 1;
  const count = odd.length === 1 ? 'Era um impostor só' : `Eram ${odd.length} impostores`;
  return {
    winner: caught ? 'grupo' : 'impostores',
    title: caught ? 'Mistério resolvido' : 'Escaparam no escuro',
    reason: `${count}: ${names(odd)}.${!caught && m.options.multiAccuse && accused.some((id) => odd.includes(id)) ? ' O grupo acertou só uma parte, e aqui precisa ser a lista exata.' : ''}`,
    winners, points, highlights: [],
  };
}

export const misterioso: ModeDefinition = {
  id: 'misterioso',
  name: 'Impostor Misterioso',
  tagline: 'Quantos são? Talvez nenhum. Talvez todos.',
  paper: 'lilas',
  min: 3,
  max: 24,
  minutes: [6, 15],
  steps: [
    'Todos recebem uma palavra. Pode haver um impostor, vários, nenhum… ou a roda inteira pode ser impostora.',
    'Deem dicas e tentem entender quem combina com quem.',
    'Na votação, acuse quantos quiser ou declare: "não tem impostor" ou "todo mundo é impostor".',
  ],
  win: 'Com impostores na roda, o grupo precisa acusar todos, e só eles. Caem os citados por mais da metade ou, sem maioria, os mais votados. Sem impostor, ou com todos impostores, vence quem declarar exatamente isso.',
  score: 'Acertar um cenário especial: 4 pontos. Pegar um impostor: 2, mais 1 para quem votou certo. Impostor que escapa: 4.',
  options: ['scenarios', 'multiAccuse', 'voting', 'selfVote', 'tie', 'difficulty', 'pairDistance', ...FLOW_OPTIONS.filter((k) => k !== 'impostorStarts'), ...TABLE_OPTIONS],
  quick: ['scenarios', 'timer', 'voting'],
  defaults: { multiAccuse: true },
  forced: { format: 'unica', finalGuess: false },
  roles: ['comum', 'impostor'],
  content: 'palavras',
  modifiers: ['palavraUnica', 'tresSegundos', 'semRepeticao', 'mimicaRelampago', 'emoji', 'interrogatorio', 'ordemMaluca', 'dicaProibida'],
  ballot: 'cenario',
  play: (o) => (o.guided ? 'turnos' : 'discussao'),
  turn: { title: 'dá uma dica', help: 'Uma dica sobre a sua palavra, sem dizê-la.' },
  check: (s, o, n) =>
    pairPool(s, o).length === 0 ? NO_PAIRS : possibleScenarios(s, o, n).length === 0 ? 'Com esse grupo, nenhum dos cenários marcados é possível. Marque outros.' : null,
  judge,
  deal(ctx) {
    const n = ctx.players.length;
    const ids = ctx.players.map((p) => p.id);
    const scenario = pick(ctx.rng, possibleScenarios(ctx.source, ctx.options, n));
    if (scenario === 'todos') {
      const big = bigCategories(ctx.source, n);
      const w = drawFresh(ctx.rng, ctx.source.words.filter((x) => big.has(x.categoryId)), ctx.recent);
      const words = shuffle(ctx.rng, relatedWords(ctx, w, n));
      return {
        scenario,
        // Todos receberam papel especial: não conta no equilíbrio entre partidas.
        special: [],
        content: { ...wordContent(ctx, w, 'A verdade'), truth: 'Cada um tinha a sua palavra', alt: '' },
        seats: ctx.players.map((p, i) => seat(p, 'impostor', words[i]!, { ...BLIND, main: words[i]! })),
      };
    }
    const count = scenario === 'nenhum' ? 0 : scenario === 'um' ? 1 : scenario === 'dois' ? 2 : randInt(ctx.rng, 3, maxImpostors(n));
    const { main, alt, content } = drawPair(ctx, pairPool(ctx.source, ctx.options));
    const odd = drawSpecial(ctx.rng, ids, count, ctx.options.balanced, ctx.memory);
    return {
      scenario,
      special: odd,
      content: count ? content : { ...content, alt: '' },
      seats: ctx.players.map((p) => {
        const item = odd.includes(p.id) ? alt : main;
        return seat(p, odd.includes(p.id) ? 'impostor' : 'comum', item, { ...BLIND, main: item });
      }),
    };
  },
};
