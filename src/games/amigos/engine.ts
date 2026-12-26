import type { Id } from '../../engine/types';
import { at, base, byPoints, deckOf, idsOf, nameOf, NO_CARDS, OWN, plural, poolOf, turnOrder, zero, type Card } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import { PACKS, type AmigosOptions, type QuestionKind } from './card';
import { QUESTIONS } from './content';

export interface Question extends Card { kind: QuestionKind; choices: string[] }

export interface Round { star: Id; text: string; kind: QuestionKind; truth: string; guesses: Record<Id, string>; hits: Record<Id, number> }

export interface AmigosState extends GameState<AmigosOptions> {
  stage: 'segredo' | 'palpites' | 'mostra' | 'resultado';
  /** Quem é o assunto, na ordem; uma entrada por pergunta. */
  stars: Id[];
  at: number;
  deck: Pick<Question, 'id' | 'text' | 'kind' | 'choices'>[];
  /** Próxima carta: anda também quando alguém troca de pergunta. */
  card: number;
  truth: string;
  guesses: Record<Id, string>;
  points: Record<Id, number>;
  log: Round[];
}

type Pre = Pick<Setup<AmigosOptions>, 'options' | 'custom' | 'adult'>;
const own = (s: Pre): Question[] => OWN(s.custom).map((c) => {
  const [text, ...choices] = c.text.split('/').map((x) => x.trim()).filter(Boolean);
  return { ...c, text: text ?? c.text, kind: choices.length > 1 ? 'multipla' as const : 'aberta' as const, choices: choices.length > 1 ? choices : [] };
});
const pool = (s: Pre) => poolOf<Question>([...QUESTIONS, ...own(s)], { packs: s.options.packs }, s.adult, PACKS.filter((p) => p.adult).map((p) => p.id)).filter((q) => s.options.kinds.includes(q.kind));
export const problem = (s: Pre) => (pool(s).length ? null : NO_CARDS);

export function create(s: Setup<AmigosOptions>): AmigosState {
  const ids = s.players.map((p) => p.id);
  const order = turnOrder(s.rng, ids, s.options.shuffleOrder);
  const stars = Array.from({ length: s.options.laps }, () => order).flat();
  const deck = deckOf(s.rng, pool(s), s.recent, stars.length + 40).map(({ id, text, kind, choices }) => ({ id, text, kind, choices }));
  if (!deck.length) throw new Error(NO_CARDS);
  return { ...base('amigos', s, 'segredo'), stage: 'segredo', stars, at: 0, deck, card: 0, truth: '', guesses: {}, points: zero(ids), log: [], used: [deck[0]!.id] };
}

export const star = (g: AmigosState): Id => g.stars[g.at]!;
export const question = (g: AmigosState) => g.deck[g.card % g.deck.length]!;
export const questionText = (g: AmigosState) => question(g).text.replaceAll('{nome}', nameOf(g, star(g)));
export const guesser = (g: AmigosState) => g.players.find((p) => p.id !== star(g) && !(p.id in g.guesses)) ?? null;

const number = (t: string) => Number(t.replace(/\./g, '').replace(',', '.').match(/-?\d+(\.\d+)?/)?.[0] ?? NaN);
const plain = (t: string) => t.trim().toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

const drawCard = (g: AmigosState, card: number): AmigosState => {
  const { id } = g.deck[card % g.deck.length]!;
  return { ...g, stage: 'segredo', card, truth: '', guesses: {}, used: g.used.includes(id) ? g.used : [...g.used, id] };
};
/** A pessoa não quer essa pergunta: vem outra, sem explicação. */
export const swap = (g: AmigosState): AmigosState => (at(g, 'segredo'), drawCard(g, g.card + 1));

function check(g: AmigosState, value: string): string {
  const q = question(g);
  const v = value.trim();
  if (!v) throw new Error('Falta a resposta');
  if (q.kind === 'multipla' && !q.choices.includes(v)) throw new Error('Opção inválida');
  if (q.kind === 'numero' && Number.isNaN(number(v))) throw new Error('Precisa ser um número');
  return v;
}
export const validNumber = (t: string) => !Number.isNaN(number(t));

export const answerTruth = (g: AmigosState, value: string): AmigosState => (at(g, 'segredo'), { ...g, truth: check(g, value), stage: 'palpites' });

export function guess(g: AmigosState, by: Id, value: string): AmigosState {
  at(g, 'palpites');
  if (guesser(g)?.id !== by) throw new Error('Não é a vez dessa pessoa');
  const next = { ...g, guesses: { ...g.guesses, [by]: check(g, value) } };
  return guesser(next) ? next : reveal(next);
}

/** Todos disseram em voz alta: mostra a resposta e a roda marca quem acertou. */
export const reveal = (g: AmigosState): AmigosState => (at(g, 'palpites'), { ...g, stage: 'mostra' });

/** Acertos que o app consegue conferir. Resposta aberta fica para a pessoa julgar. */
export function autoHits(g: AmigosState): Id[] {
  const q = question(g);
  const entries = Object.entries(g.guesses);
  if (q.kind === 'numero') {
    const goal = number(g.truth);
    const best = Math.min(...entries.map(([, v]) => Math.abs(number(v) - goal)));
    return entries.filter(([, v]) => Math.abs(number(v) - goal) === best).map(([id]) => id);
  }
  return entries.filter(([, v]) => plain(v) === plain(g.truth)).map(([id]) => id);
}

export function score(g: AmigosState, hits: readonly Id[]): AmigosState {
  at(g, 'mostra');
  if (hits.includes(star(g))) throw new Error('A pessoa da vez não pontua');
  const q = question(g);
  const worth = (id: Id) => (q.kind === 'numero' && g.options.bullseye && g.guesses[id] !== undefined && number(g.guesses[id]) === number(g.truth) ? 2 : 1);
  const won = Object.fromEntries(hits.map((id) => [id, worth(id)]));
  const points = { ...g.points };
  for (const [id, n] of Object.entries(won)) points[id]! += n;
  const next = { ...g, points, log: [...g.log, { star: star(g), text: questionText(g), kind: q.kind, truth: g.truth, guesses: g.guesses, hits: won }] };
  return g.at + 1 >= g.stars.length ? finish(next) : drawCard({ ...next, at: g.at + 1 }, g.card + 1);
}

/** Parar antes do fim, entre uma pergunta e outra. */
export const stop = (g: AmigosState): AmigosState => (at(g, 'segredo'), finish(g));
const finish = (g: AmigosState): AmigosState => ({ ...g, stage: 'resultado', outcome: outcome(g) });

function outcome(g: AmigosState): GameOutcome {
  const highlights: string[] = [];
  const known = idsOf(g).map((id) => ({ id, n: g.log.filter((l) => l.star === id).reduce((s, l) => s + Object.keys(l.hits).length, 0) })).sort((a, b) => b.n - a.n);
  if (known[0]!.n > 0) highlights.push(`${nameOf(g, known[0]!.id)} é um livro aberto: ${plural(known[0]!.n, 'acerto', 'acertos')}.`);
  const mystery = known.filter((k) => k.n === 0 && g.log.some((l) => l.star === k.id));
  if (known[0]!.n > 0 && mystery.length === 1) highlights.push(`Ninguém acertou nada sobre ${nameOf(g, mystery[0]!.id)}.`);
  return {
    ...byPoints(g, g.points, { title: (_, tie) => (tie ? 'Amigos de verdade' : 'Amigo de verdade'), reason: (n, b, tie) => `${n} ${tie ? 'conhecem' : 'conhece'} a roda melhor do que ninguém: ${plural(b, 'ponto', 'pontos')}.`, nobody: ['Vocês se conhecem?', 'Nenhum acerto. Marquem mais encontros.'] }),
    highlights, truth: plural(g.log.length, 'pergunta', 'perguntas'),
  };
}
