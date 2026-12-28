/** Tá Sabendo?: cria a partida e liga as jogadas às regras da modalidade. */
import { seededRng, shuffle } from '../../engine/rng';
import type { Paper } from '../../engine/modes';
import type { Id } from '../../engine/types';
import { at, base, turnOrder, zero } from '../engine-kit';
import type { Setup } from '../types';
import { openBracket } from './bracket';
import { fightsFor, maxTeams, PACKS, type QuizMode, type SabendoOptions } from './card';
import { answerClock, ask, inGame, record, type Rules } from './core';
import { catsWith, decks, eligible, planFor } from './draw';
import { helpsAtStart } from './helps';
import { classico } from './modes/classico';
import { duelo } from './modes/duelo';
import { equipes } from './modes/equipes';
import { canPass, pass, passa } from './modes/passa';
import { relampago, startRun, stopRun } from './modes/relampago';
import { sobrevivencia } from './modes/sobrevivencia';
import { isRescue, tudo } from './modes/tudo';
import { betOk, blankTally } from './score';
import { formTeams, moveTo, restyle, split } from './teams';
import type { SabendoState, Side } from './types';
import { outcomeOf } from './verdict';

const RULES: Record<QuizMode, Rules> = { classico, passa, duelo, tudo, relampago, sobrevivencia, equipes };
const MAX_FIGHTS = 66;
/** Perguntas da turma que entram em uma partida. As que ainda não saíram vêm primeiro. */
const OWN_MAX = 200;

export function problem(s: Pick<Setup<SabendoOptions>, 'options' | 'custom' | 'adult' | 'players'>): string | null {
  const o = s.options;
  const n = s.players.length;
  if (o.mode === 'equipes' && n < 4) return 'Quiz em Equipes precisa de pelo menos 4 pessoas.';
  if (o.mode === 'tudo' && n > 16) return 'Tudo ou Nada aceita até 16 pessoas.';
  if (o.mode === 'duelo' && n > 2 && fightsFor(o, n) > MAX_FIGHTS) return `Todos contra todos com ${n} pessoas daria ${fightsFor(o, n)} duelos. Use o mata-mata.`;
  const { bank, own } = eligible(s);
  const have = bank.length + own.length;
  const need = Math.max(8, n);
  if (have === 0) return 'Não há perguntas desse nível nas categorias marcadas. Marque mais categorias.';
  return have < need ? `Só ${have === 1 ? 'há 1 pergunta' : `há ${have} perguntas`} com essas escolhas, e são precisas ${need}. Marque mais categorias.` : null;
}

export function create(s: Setup<SabendoOptions>): SabendoState {
  const why = problem(s);
  const start = base('sabendo', s, 'vez');
  if (why) throw new Error(why);
  const { rng, options: o, players } = s;
  const { bank, own: all } = eligible(s);
  const old = new Set(s.recent);
  const own = all.length <= OWN_MAX ? all : shuffle(rng, all).sort((a, b) => Number(old.has(a.id)) - Number(old.has(b.id))).slice(0, OWN_MAX);
  const sides: Side[] = o.mode === 'equipes' ? formTeams(rng, players, o, s.before) : players.map((p) => ({ id: p.id, name: p.name, members: [p.id] }));
  const ids = sides.map((x) => x.id);
  // Em duelo, a ordem é a da chave; nos times, a dos times.
  const order = o.mode === 'duelo' ? turnOrder(rng, ids, o.pairing === 'sorteio') : o.mode === 'equipes' ? ids : turnOrder(rng, ids, o.shuffleOrder);
  const long = o.mode === 'relampago' || o.mode === 'sobrevivencia' ? 60 : o.mode === 'duelo' ? 30 : o.rounds;
  const plan = planFor(rng, o.difficulty, long);
  const seed = Math.floor(rng() * 2 ** 32);
  const g: SabendoState = {
    ...start, options: o, mode: o.mode, stage: 'vez', seed, own, ...decks(seededRng(seed ^ 0x9e3779b9), [...bank, ...own], s.recent), sides, order, turn: 0, round: 1, plan, up: { level: plan[0]!, cat: null },
    q: null, clock: null, talking: false, score: zero(ids, o.mode === 'tudo' ? o.start : 0), lives: o.mode === 'sobrevivencia' ? zero(ids, o.lives) : {}, helps: helpsAtStart(o, ids),
    tally: Object.fromEntries(ids.map((id) => [id, blankTally()])), outAt: {}, passes: 0, bet: 0, bracket: o.mode === 'duelo' ? openBracket(order, o.cup) : null, extra: false, missed: [],
  };
  return RULES[o.mode].open(g);
}

export const catName = (g: Pick<SabendoState, 'own'>, cat: string): string => PACKS.find((p) => p.id === cat)?.name ?? g.own.find((q) => q.cat === cat)?.catName ?? 'Da turma';

/** Passa da resposta para o que vem depois; no fim, monta o resultado. */
export function moveOn(g: SabendoState): SabendoState {
  at(g, 'resposta', 'volta');
  const after = RULES[g.mode].next(g);
  return after.stage === 'resultado' ? { ...after, outcome: outcomeOf(after, RULES[g.mode], (cat) => catName(after, cat)) } : after;
}

/** Abre a pergunta da vez. No relâmpago, dispara o relógio da pessoa. */
export function begin(g: SabendoState, now: number): SabendoState {
  at(g, 'vez', 'chave');
  if (g.mode === 'relampago') return startRun(g, now);
  const id = g.order[g.turn]!;
  const asked = ask(g, id, now);
  return isRescue(g) ? { ...asked, q: { ...asked.q!, rescue: true } } : asked;
}

/** Confirma a aposta e abre a pergunta. */
export function placeBet(g: SabendoState, bet: number, now: number): SabendoState {
  at(g, 'aposta');
  const id = g.order[g.turn]!;
  if (!betOk(g, id, bet)) throw new Error('Aposta fora do limite');
  return { ...ask(g, id, now), bet };
}

/** O time já decidiu, ou acabou a conversa: começa o tempo de responder. */
export function stopTalk(g: SabendoState, now: number): SabendoState {
  return g.stage === 'pergunta' && g.talking ? { ...g, talking: false, clock: answerClock(g, now) } : g;
}

/** Resposta confirmada. Alternativa cortada não vale. */
export function answer(g: SabendoState, picked: number, now: number): SabendoState {
  const q = g.q;
  if (g.stage !== 'pergunta' || !q || g.talking || q.gone.includes(picked) || picked < 0 || picked > 3) return g;
  const done = record(g, picked === q.right ? 'certo' : 'errado', picked, now);
  // O bônus de rapidez e o relâmpago precisam do relógio como estava na hora da resposta.
  const judged = RULES[g.mode].judge({ ...done, clock: g.clock }, now);
  return judged.stage === 'resposta' ? { ...judged, clock: null } : judged;
}

/** O tempo acabou. Conta como erro, menos quando ainda dá para passar ou a conversa só virou resposta. */
export function timeUp(g: SabendoState, now: number): SabendoState {
  if (g.stage !== 'pergunta') return g;
  if (g.mode === 'relampago') return stopRun(g);
  if (g.talking) return stopTalk(g, now);
  if (canPass(g)) return pass(g, now);
  const judged = RULES[g.mode].judge({ ...record(g, 'tempo', null, now), clock: g.clock }, now);
  return judged.stage === 'resposta' ? { ...judged, clock: null } : judged;
}

/** Ninguém mais pode passar e quem está com a pergunta não sabe: mostra a resposta, sem castigo. */
export function giveUp(g: SabendoState, now: number): SabendoState {
  return g.stage === 'pergunta' && g.mode === 'passa' && !canPass(g) ? { ...RULES.passa.judge(record(g, 'ninguem', null, now), now), clock: null } : g;
}

// ── Times e duelos escolhidos pela roda ─────────────────────────────────────

const editing = (g: SabendoState) => at(g, 'times');
export const setMember = (g: SabendoState, id: Id, team: Id): SabendoState => (editing(g), { ...g, sides: moveTo(g.sides, id, team) });
export const setLook = (g: SabendoState, team: Id, look: { name?: string; paper?: Paper }): SabendoState => (editing(g), { ...g, sides: restyle(g.sides, team, look) });
export function reshuffle(g: SabendoState): SabendoState {
  editing(g);
  const rng = seededRng(g.seed);
  const groups = split(rng, g.players.map((p) => p.id), g.sides.length, 'sorteio');
  return { ...g, seed: Math.floor(rng() * 2 ** 32), sides: g.sides.map((s, i) => ({ ...s, members: groups[i]! })) };
}
/** Time vazio não joga. */
export const teamsReady = (g: SabendoState) => g.sides.every((s) => s.members.length > 0) && g.sides.length <= maxTeams(g.players.length);
export const closeTeams = (g: SabendoState): SabendoState => (editing(g), teamsReady(g) ? { ...g, stage: 'vez' } : g);

/** Antes do primeiro duelo, a roda pode trocar duas pessoas de lugar na chave. */
export const canSwap = (g: SabendoState) => g.stage === 'chave' && g.options.pairing === 'manual' && g.order.length > 2 && g.used.length === 0;
export function swapSeats(g: SabendoState, a: Id, b: Id): SabendoState {
  if (!canSwap(g) || a === b) return g;
  const order = g.order.map((id) => (id === a ? b : id === b ? a : id));
  return RULES.duelo.open({ ...g, order, turn: 0, bracket: openBracket(order, g.options.cup) });
}

export const alive = inGame;
/** O que dá para escolher com a ajuda da categoria: só onde ainda há pergunta do nível da vez. */
export const catChoices = (g: SabendoState): string[] => catsWith(g, g.up.level);
