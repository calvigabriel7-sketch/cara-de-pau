import { shuffle } from '../rng';
import type { Id, Match, Outcome } from '../types';
import type { ModeDefinition } from './definition';
import { drawPair, FLOW_OPTIONS, NO_PAIRS, pairPool, seat } from './shared';

/** Tamanho das duas facções. Ninguém fica sozinho: seriam zero aliados para achar. */
export function factionSizes(players: number, split: 'equilibrado' | 'assimetrico', coin: number): [number, number] {
  const small = split === 'assimetrico' ? Math.max(2, Math.floor(players / 3)) : Math.floor(players / 2);
  return coin < 0.5 ? [small, players - small] : [players - small, small];
}

export interface FactionResult { id: Id; hits: number; misses: number; perfect: boolean; net: number }

export function factionResults(m: Match): FactionResult[] {
  const ballots = m.log.at(-1)?.ballots ?? {};
  return m.seats.map((s) => {
    const allies = m.seats.filter((x) => x.role === s.role && x !== s).map((x) => x.player.id);
    const chosen = ballots[s.player.id] ?? [];
    const hits = chosen.filter((id) => allies.includes(id)).length;
    const misses = chosen.length - hits;
    return { id: s.player.id, hits, misses, perfect: misses === 0 && hits === allies.length, net: hits - misses };
  });
}

function judge(m: Match): Outcome {
  const results = factionResults(m);
  const best = Math.max(...results.map((r) => r.net));
  const winners = best > 0 ? results.filter((r) => r.net === best).map((r) => r.id) : [];
  const points: Record<Id, number> = {};
  for (const r of results) points[r.id] = Math.max(0, r.net) + (r.perfect ? 2 : 0);
  const avg = (role: string) => {
    const list = results.filter((r) => m.seats.find((s) => s.player.id === r.id)!.role === role);
    return list.reduce((sum, r) => sum + r.net, 0) / list.length;
  };
  const [a, b] = [avg('faccaoA'), avg('faccaoB')];
  const name = (id: Id) => m.seats.find((s) => s.player.id === id)!.player.name;
  return {
    winner: winners.length ? 'individual' : 'ninguem',
    title: winners.length ? (winners.length === 1 ? `Faro fino, ${name(winners[0]!)}` : 'Faro fino') : 'Todo mundo perdido',
    reason: winners.length === m.seats.length ? 'Todo mundo reconheceu a própria facção igualmente bem.' : winners.length ? `${winners.map(name).join(', ')} ${winners.length === 1 ? 'reconheceu' : 'reconheceram'} melhor a própria facção.` : 'Ninguém acertou mais aliados do que errou.',
    winners,
    points,
    highlights: a === b ? ['As duas facções se acharam na mesma medida.'] : [`A facção ${a > b ? m.content.truth : m.content.alt} se reconheceu melhor.`],
  };
}

export const faccoes: ModeDefinition = {
  id: 'faccoes',
  name: 'Duas Facções',
  tagline: 'Metade está com você. Qual metade?',
  paper: 'vermelho',
  min: 4,
  max: 24,
  minutes: [8, 15],
  steps: [
    'A roda se divide em duas facções secretas, cada uma com sua palavra. As palavras são parecidas.',
    'Deem dicas para achar aliados sem se entregar para o outro lado.',
    'Cada um marca, em segredo, quem acha que está na sua facção. Só então os grupos aparecem.',
  ],
  win: 'Não há eliminação. Vence quem reconhecer melhor a própria facção.',
  score: '1 ponto por aliado certo, menos 1 por engano (nunca abaixo de zero), mais 2 por acertar a facção inteira.',
  options: ['factionSplit', 'difficulty', 'pairDistance', ...FLOW_OPTIONS.filter((k) => k !== 'impostorStarts'), 'avoidRepeats', 'scoring'],
  quick: ['factionSplit', 'pairDistance', 'timer'],
  defaults: {},
  forced: { voting: 'digital', format: 'unica', finalGuess: false },
  roles: ['faccaoA', 'faccaoB'],
  content: 'palavras',
  modifiers: ['palavraUnica', 'tresSegundos', 'semRepeticao', 'mimicaRelampago', 'emoji', 'interrogatorio', 'ordemMaluca', 'dicaProibida'],
  ballot: 'faccao',
  play: (o) => (o.guided ? 'turnos' : 'discussao'),
  turn: { title: 'dá uma dica', help: 'Uma dica sobre a sua palavra, sem dizê-la.' },
  check: (s, o) => (pairPool(s, o).length ? null : NO_PAIRS),
  judge,
  deal(ctx) {
    const { main, alt, content } = drawPair(ctx, pairPool(ctx.source, ctx.options));
    const split = ctx.players.length >= 6 ? ctx.options.factionSplit : 'equilibrado';
    const [sizeA] = factionSizes(ctx.players.length, split, ctx.rng());
    const groupA = shuffle(ctx.rng, ctx.players.map((p) => p.id)).slice(0, sizeA);
    return {
      content: { ...content, label: 'As palavras eram' },
      special: [],
      seats: ctx.players.map((p) => {
        const a = groupA.includes(p.id);
        const item = a ? main : alt;
        return seat(p, a ? 'faccaoA' : 'faccaoB', item, { kicker: 'A palavra da sua facção é', main: item, note: 'Ache quem tem a mesma. A outra facção tem uma parecida.' });
      }),
    };
  },
};
