/** O que todas as modalidades fazem do mesmo jeito: pôr a pergunta na mesa e anotar a resposta. */
import { newClock, startClock } from '../../engine/clock';
import type { Clock, Id } from '../../engine/types';
import type { GameOutcome } from '../types';
import { deal, draw, levelFor } from './draw';
import { counted } from './score';
import type { Asked, Level, Question, Result, SabendoState, Side } from './types';

/** Uma modalidade: como começa, o que a resposta muda, quem vem depois e quem vence. */
export interface Rules {
  open: (g: SabendoState) => SabendoState;
  /** A resposta já está anotada em `g.q`. */
  judge: (g: SabendoState, now: number) => SabendoState;
  /** Da resposta mostrada para a próxima vez, ou para o fim. */
  next: (g: SabendoState) => SabendoState;
  verdict: (g: SabendoState) => Verdict;
}
export interface Verdict extends Pick<GameOutcome, 'title' | 'reason' | 'truth' | 'tone'> {
  /** Colocação por competidor: pessoa ou time. */
  places: Id[][];
  /** Vazio quando ninguém merece. */
  champions: Id[];
  points: Record<Id, number>;
  facts?: string[];
}

export const sideOf = (g: Pick<SabendoState, 'sides'>, id: Id): Side => g.sides.find((s) => s.id === id)!;
export const inGame = (g: SabendoState): Id[] => g.order.filter((id) => g.outAt[id] === undefined);
/** De quem é a vez agora, ou de quem será. */
export const turnOf = (g: SabendoState): Id => (g.stage === 'pergunta' || g.stage === 'resposta' || g.stage === 'volta' ? g.q!.by : g.order[g.turn]!);
export const planAt = (g: SabendoState, i: number): Level => g.plan[i % g.plan.length]!;

/** Próxima vez na mesma rodada, pulando quem saiu; `null` quando a rodada acabou. */
export function laterTurn(g: SabendoState): number | null {
  for (let i = g.turn + 1; i < g.order.length; i++) if (g.outAt[g.order[i]!] === undefined) return i;
  return null;
}
export const firstTurn = (g: SabendoState): number => g.order.findIndex((id) => g.outAt[id] === undefined);

/** Deixa a próxima pergunta combinada: só o nível, ou também a categoria. */
export const upTo = (g: SabendoState, level: Level, cat: string | null = null, stage: SabendoState['stage'] = 'vez'): SabendoState => ({ ...g, stage, clock: null, talking: false, passes: 0, bet: 0, up: { level, cat } });
/** Começa uma rodada: todos dela com o mesmo nível. */
export function openRound(g: SabendoState, round: number, level: Level = planAt(g, round - 1)): SabendoState {
  return { ...g, round, turn: firstTurn(g), up: { level: levelFor(g, level, inGame(g).length), cat: null } };
}

/** Primeira rodada: a turma inteira com o mesmo nível. */
export const firstRound = (g: SabendoState): SabendoState => { const n = openRound(g, 1); return upTo(n, n.up.level); };

const running = (seconds: number, now: number): Clock | null => { const c = newClock(seconds); return c && startClock(c, now); };

/** Pergunta nova na mesa, com as respostas embaralhadas. */
export function put(g: SabendoState, by: Id, level: Level, cat: string | null, now: number): SabendoState {
  const [question, drawn] = draw(g, level, cat);
  const [dealt, next] = deal(question, drawn);
  return { ...next, stage: 'pergunta', used: next.used.includes(question.id) ? next.used : [...next.used, question.id], q: fresh(question, dealt, by, now) };
}
const fresh = (q: Question, dealt: { options: string[]; right: number }, by: Id, now: number): Asked =>
  ({ id: q.id, cat: q.cat, level: q.level, text: q.text, why: q.why, ...dealt, by, from: by, shownAt: now, picked: null, gone: [], result: null, gain: 0, ms: 0 });

/** Abre a pergunta combinada e liga o relógio: primeiro a conversa, quando há, depois a resposta. */
export function ask(g: SabendoState, by: Id, now: number): SabendoState {
  const next = put(g, by, g.up.level, g.up.cat, now);
  const talk = g.mode === 'equipes' ? g.options.talk : 0;
  return { ...next, talking: talk > 0, clock: running(talk || g.options.time, now) };
}
export const answerClock = (g: SabendoState, now: number, extra = 0): Clock | null => (g.options.time ? running(g.options.time + extra, now) : null);

/** Anota a resposta de quem está com a pergunta. */
export function record(g: SabendoState, result: Result, picked: number | null, now: number): SabendoState {
  const q = g.q!;
  const ok = result === 'certo';
  const ms = now - q.shownAt;
  const missed = ok || g.missed.some((m) => m.text === q.text) ? g.missed.filter((m) => !ok || m.text !== q.text) : [...g.missed, { text: q.text, answer: q.options[q.right]!, level: q.level }].slice(-40);
  return { ...g, stage: 'resposta', clock: null, talking: false, missed, q: { ...q, result, picked, ms }, tally: { ...g.tally, [q.by]: counted(g.tally[q.by]!, q.cat, ok, ms) } };
}
/** Soma no placar e mostra quanto foi. */
export function pay(g: SabendoState, id: Id, n: number): SabendoState {
  return { ...g, score: { ...g.score, [id]: g.score[id]! + n }, q: g.q && g.q.by === id ? { ...g.q, gain: g.q.gain + n } : g.q };
}

/** Quem está empatado no topo. */
export function leaders(g: SabendoState): Id[] {
  const best = Math.max(...g.sides.map((s) => g.score[s.id]!));
  return g.sides.filter((s) => g.score[s.id] === best).map((s) => s.id);
}

/**
 * Fim das rodadas combinadas. Empatou no topo, com desempate ligado: só os empatados jogam mais uma,
 * e outra, até sobrar um na frente. Devolve `null` quando acabou de verdade.
 */
export function roundsNext(g: SabendoState): SabendoState | null {
  const later = laterTurn(g);
  if (later !== null) return upTo({ ...g, turn: later }, g.up.level);
  const done = g.round >= g.options.rounds;
  if (!done) { const n = openRound(g, g.round + 1); return upTo(n, n.up.level); }
  const top = leaders(g);
  if (!g.options.tiebreak || top.length < 2) return null;
  const n = openRound({ ...g, order: g.order.filter((id) => top.includes(id)), extra: true }, g.round + 1, g.extra ? 'dificil' : 'medio');
  return upTo(n, n.up.level);
}
