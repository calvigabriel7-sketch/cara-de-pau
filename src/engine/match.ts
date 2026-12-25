/**
 * Máquina de estados da partida. Toda função recebe uma partida e devolve outra, sem
 * tocar em relógio, armazenamento ou tela: quem chama informa a hora e a aleatoriedade.
 */
import type { ContentSource } from './content-types';
import { extendClock, newClock, pauseClock, startClock } from './clock';
import { questionChain, type DrawMemory } from './draw';
import { BASE_MODES, CHAOS_BASES, MODES } from './modes';
import { applyModifiers, drawModifiers, INTENSITY } from './modifiers';
import { alive, isHostile, judge, seatOf, standing } from './outcome';
import { pick, shuffle, uid, type Rng } from './rng';
import {
  EVERYBODY, NOBODY,
  type BaseModeId, type Id, type Match, type MatchOptions, type ModeId, type ModifierId, type Player, type Stroke, type Tally,
} from './types';
import { castBallot, countVotes, newVote, nextVoter } from './voting';

export interface MatchInput {
  mode: ModeId;
  players: Player[];
  number: number;
  /** Configuração resolvida de cada modo (o Caos e a Roleta precisam da do modo sorteado). */
  optionsFor: (mode: ModeId) => MatchOptions;
  source: ContentSource;
  recent: readonly string[];
  memory: DrawMemory;
  /** Último modo jogado, para a Roleta não repetir. */
  lastMode?: ModeId | null;
  rng: Rng;
}

const fits = (mode: ModeId, n: number) => n >= MODES[mode].min && n <= MODES[mode].max;

export function baseProblem(id: BaseModeId, input: Pick<MatchInput, 'optionsFor' | 'source'>, n: number): string | null {
  const mode = BASE_MODES[id];
  if (n < mode.min) return `${mode.name} precisa de pelo menos ${mode.min} pessoas.`;
  if (n > mode.max) return `${mode.name} aceita até ${mode.max} pessoas.`;
  return mode.check(input.source, input.optionsFor(id), n);
}

const chaosPool = (input: Pick<MatchInput, 'optionsFor' | 'source'>, n: number) =>
  input.optionsFor('caos').chaosBases.filter((id) => CHAOS_BASES.includes(id) && baseProblem(id, input, n) === null);

function roulettePool(input: Pick<MatchInput, 'optionsFor' | 'source'>, n: number): Exclude<ModeId, 'roleta'>[] {
  return input.optionsFor('roleta').rouletteModes.filter((id) =>
    id === 'caos' ? chaosPool(input, n).length > 0 : fits(id, n) && baseProblem(id, input, n) === null,
  );
}

/** Explica por que a partida não pode começar, ou `null` se estiver tudo certo. */
export function matchProblem(mode: ModeId, input: Pick<MatchInput, 'optionsFor' | 'source'>, n: number): string | null {
  if (n < MODES[mode].min) return `${MODES[mode].name} precisa de pelo menos ${MODES[mode].min} pessoas.`;
  if (n > MODES[mode].max) return `O limite é de ${MODES[mode].max} pessoas.`;
  if (mode === 'caos') return chaosPool(input, n).length ? null : 'Marque pelo menos um modo que funcione com esse grupo.';
  if (mode === 'roleta') return roulettePool(input, n).length ? null : 'Marque pelo menos um modo que funcione com esse grupo.';
  return baseProblem(mode, input, n);
}

export function createMatch(input: MatchInput): { match: Match; special: Id[] } {
  const { rng, players } = input;
  const n = players.length;
  if (new Set(players.map((p) => p.id)).size !== n) throw new Error('Jogador repetido');
  const problem = matchProblem(input.mode, input, n);
  if (problem) throw new Error(problem);

  let mode: ModeId = input.mode;
  if (mode === 'roleta') {
    const pool = roulettePool(input, n);
    const other = pool.filter((id) => id !== input.lastMode);
    mode = pick(rng, other.length ? other : pool);
  }

  let base: BaseModeId;
  let modifiers: ModifierId[] = [];
  let options: MatchOptions;
  if (mode === 'caos') {
    base = pick(rng, chaosPool(input, n));
    modifiers = drawModifiers(rng, BASE_MODES[base].modifiers, INTENSITY[input.optionsFor('caos').chaosIntensity]);
    options = applyModifiers(input.optionsFor(base), modifiers);
  } else {
    base = mode as BaseModeId;
    options = input.optionsFor(base);
  }

  const deal = BASE_MODES[base].deal({ players, options, source: input.source, recent: input.recent, memory: input.memory, rng });
  const match: Match = {
    id: uid(rng),
    number: input.number,
    modeId: mode,
    base,
    viaRoulette: input.mode === 'roleta',
    options,
    modifiers,
    seats: deal.seats,
    content: deal.content,
    ...(deal.scenario ? { scenario: deal.scenario } : {}),
    stage: 'regras',
    revealIndex: 0,
    round: 1,
    lap: 1,
    order: [],
    turn: 0,
    targets: [],
    answers: {},
    emojis: {},
    strokes: [],
    turnFrom: 0,
    accusers: [],
    suspect: null,
    clock: null,
    vote: null,
    log: [],
    guess: null,
    outcome: null,
  };
  return { match: { ...match, ...newOrder(match, rng) }, special: deal.special };
}

/** Ordem da rodada: começa em alguém sorteado e segue a roda, ou é toda embaralhada. */
function newOrder(m: Match, rng: Rng): Pick<Match, 'order' | 'targets' | 'turn'> {
  const ids = alive(m).map((s) => s.player.id);
  let order: Id[];
  if (m.options.shuffleOrder) order = shuffle(rng, ids);
  else {
    const start = Math.floor(rng() * ids.length);
    order = [...ids.slice(start), ...ids.slice(0, start)];
  }
  return { order, turn: 0, targets: m.base === 'local' ? questionChain(rng, order) : [] };
}

const expect = (m: Match, ...stages: Match['stage'][]) => {
  if (!stages.includes(m.stage)) throw new Error(`Ação inválida na etapa ${m.stage}`);
};

export const currentPlayer = (m: Match): Player => seatOf(m, m.order[m.turn] ?? m.order[0]!).player;
export const needsAnswer = (m: Match) => m.content.kind === 'perguntas' && m.options.answerMode === 'individual';

// ── Revelação ───────────────────────────────────────────────────────────────

export const begin = (m: Match): Match => (expect(m, 'regras'), { ...m, stage: 'revelacao', revealIndex: 0 });

/** O jogador da vez terminou de ver. Só avança: não existe caminho de volta. */
export function seen(m: Match, answer?: string): Match {
  expect(m, 'revelacao');
  const id = m.seats[m.revealIndex]!.player.id;
  let next = m;
  if (needsAnswer(m)) {
    if (!answer?.trim()) throw new Error('Falta a resposta');
    next = { ...m, answers: { ...m.answers, [id]: answer.trim() } };
  }
  if (m.revealIndex + 1 < m.seats.length) return { ...next, revealIndex: m.revealIndex + 1 };
  return enterPlay({ ...next, revealIndex: m.seats.length });
}

function enterPlay(m: Match): Match {
  const stage = BASE_MODES[m.base].play(m.options);
  if (stage === 'turnos' || stage === 'desenho') return { ...m, stage, clock: newClock(m.options.turnTimer) };
  return { ...m, stage, clock: newClock(m.options.timer) };
}

export function registerAnswers(m: Match, answers: Record<Id, string>): Match {
  expect(m, 'registro');
  const clean = Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
  return { ...m, answers: clean, stage: 'mural' };
}

// ── Vezes ───────────────────────────────────────────────────────────────────

export function nextTurn(m: Match, rng: Rng, now: number): Match {
  expect(m, 'turnos', 'desenho');
  const clock = newClock(m.options.turnTimer);
  const turnFrom = m.strokes.length;
  if (m.turn + 1 < m.order.length) return { ...m, turn: m.turn + 1, clock, turnFrom };
  if (m.lap < m.options.laps) {
    const again = m.modifiers.includes('ordemMaluca') || m.base === 'local' ? newOrder(m, rng) : { turn: 0 };
    return { ...m, ...again, lap: m.lap + 1, clock, turnFrom };
  }
  return endTurns(m, rng, now);
}

/** Encerra as vezes e abre o interrogatório (se houver) ou a discussão, já com o tempo correndo. */
export function endTurns(m: Match, rng: Rng, now: number): Match {
  expect(m, 'turnos', 'desenho');
  if (m.modifiers.includes('interrogatorio'))
    return { ...m, stage: 'interrogatorio', suspect: pick(rng, alive(m)).player.id, clock: newClock(60) };
  return openDiscussion(m, now);
}

export function openDiscussion(m: Match, now: number, seconds = m.options.timer): Match {
  const clock = newClock(seconds);
  return { ...m, stage: 'discussao', vote: null, clock: clock && startClock(clock, now) };
}

export const endInterrogation = (m: Match, now: number): Match => (expect(m, 'interrogatorio'), openDiscussion(m, now));

/** Emojis de uma pessoa, uma linha por volta. */
export const emojiLaps = (m: Match, id: Id): string[] => (m.emojis[id] ?? '').split('\n');

/** Troca os emojis da volta atual e guarda os das anteriores. */
export function setEmojis(m: Match, id: Id, emojis: string): Match {
  expect(m, 'turnos');
  const before = emojiLaps(m, id);
  const laps = Array.from({ length: m.lap }, (_, i) => (i === m.lap - 1 ? emojis : (before[i] ?? '')));
  return { ...m, emojis: { ...m.emojis, [id]: laps.join('\n') } };
}

export const strokesThisTurn = (m: Match) => m.strokes.length - m.turnFrom;

export function addStroke(m: Match, stroke: Stroke): Match {
  expect(m, 'desenho');
  if (stroke.by !== currentPlayer(m).id) throw new Error('Não é a vez dessa pessoa');
  if (m.options.strokeLimit > 0 && strokesThisTurn(m) >= m.options.strokeLimit) return m;
  return { ...m, strokes: [...m.strokes, stroke] };
}

/** Só desfaz traço da vez atual; os dos outros ficam fora de alcance. */
export function undoStroke(m: Match): Match {
  expect(m, 'desenho');
  return strokesThisTurn(m) > 0 ? { ...m, strokes: m.strokes.slice(0, -1) } : m;
}

// ── Relógio ─────────────────────────────────────────────────────────────────

export const runClock = (m: Match, now: number): Match => (m.clock ? { ...m, clock: startClock(m.clock, now) } : m);
export const stopClock = (m: Match, now: number): Match => (m.clock ? { ...m, clock: pauseClock(m.clock, now) } : m);
export const addTime = (m: Match, seconds: number, now: number): Match => (m.clock ? { ...m, clock: extendClock(m.clock, seconds, now) } : m);

// ── Votação ─────────────────────────────────────────────────────────────────

export function openVote(m: Match): Match {
  expect(m, 'discussao', 'mural', 'turnos', 'interrogatorio');
  const ids = alive(m).map((s) => s.player.id);
  const declarations = BASE_MODES[m.base].ballot === 'cenario' ? [NOBODY, EVERYBODY] : [];
  return { ...m, stage: 'votacao', clock: null, vote: newVote(ids, ids, declarations) };
}

export const allowsMulti = (m: Match) =>
  BASE_MODES[m.base].ballot === 'faccao' || (BASE_MODES[m.base].ballot === 'cenario' && m.options.multiAccuse);

export function cast(m: Match, voter: Id, targets: string[]): Match {
  expect(m, 'votacao');
  const faccao = BASE_MODES[m.base].ballot === 'faccao';
  const vote = castBallot(m.vote!, voter, targets, { selfVote: m.options.selfVote, multi: allowsMulti(m) });
  const next = { ...m, vote };
  if (nextVoter(vote)) return next;
  if (faccao) return finish({ ...next, log: [...m.log, { number: m.round, tally: null, ballots: vote.ballots, out: null, outRole: null }] });
  return settle(next, countVotes(vote, allowsMulti(m)));
}

/** Decisão tomada em voz alta. Lista vazia = a roda não chegou a um acordo. */
export function decideAloud(m: Match, targets: string[]): Match {
  expect(m, 'votacao');
  const valid = [...m.vote!.candidates, ...m.vote!.declarations];
  if (targets.some((t) => !valid.includes(t))) throw new Error('Alvo inválido');
  if (targets.length > 1 && (!allowsMulti(m) || targets.some((t) => t.startsWith('#')))) throw new Error('Só um alvo');
  return settle(m, { counts: {}, top: targets, decided: targets, tie: targets.length === 0 });
}

function settle(m: Match, tally: Tally): Match {
  const eliminates = BASE_MODES[m.base].ballot === 'eliminacao';
  const out = eliminates && !tally.tie ? tally.decided[0]! : null;
  return {
    ...m,
    stage: 'apuracao',
    clock: null,
    seats: out ? m.seats.map((s) => (s.player.id === out ? { ...s, alive: false } : s)) : m.seats,
    log: [...m.log, { number: m.round, tally, ballots: m.vote?.ballots ?? {}, out, outRole: out ? seatOf(m, out).role : null }],
  };
}

/** Acusação direta no Local Secreto: cada pessoa pode fazer uma por rodada. */
export function accuse(m: Match, by: Id, target: Id, agreed: boolean): Match {
  expect(m, 'turnos', 'discussao');
  if (m.accusers.includes(by)) throw new Error('Essa pessoa já acusou');
  if (by === target) throw new Error('Não dá para se acusar');
  const next = { ...m, accusers: [...m.accusers, by] };
  if (!agreed) return next;
  const vote = newVote([by], [target]);
  return settle({ ...next, vote: { ...vote, ballots: { [by]: [target] } } }, { counts: {}, top: [target], decided: [target], tie: false });
}

const tiesInRound = (m: Match) => m.log.filter((l) => l.number === m.round && l.tally?.tie).length;

/** O que acontece ao sair da tela de apuração. */
export type NextStep = 'revotar' | 'discutir' | 'palpite' | 'fim' | 'rodada';

export function nextStep(m: Match): NextStep {
  const last = m.log.at(-1)!;
  if (last.tally?.tie) {
    // Um segundo empate na mesma rodada encerra a votação sem eliminar ninguém.
    if (m.options.tie !== 'ninguem' && tiesInRound(m) < 2) return m.options.tie;
    return m.options.format === 'unica' ? 'fim' : 'rodada';
  }
  if (BASE_MODES[m.base].ballot === 'cenario') return 'fim';
  const caught = last.outRole !== null && isHostile(last.outRole);
  if (m.options.format === 'unica') return caught && m.options.finalGuess ? 'palpite' : 'fim';
  const side = standing(m);
  if (side === null) return 'rodada';
  return side === 'grupo' && m.options.finalGuess ? 'palpite' : 'fim';
}

export function proceed(m: Match, rng: Rng, now: number): Match {
  expect(m, 'apuracao');
  const last = m.log.at(-1)!;
  switch (nextStep(m)) {
    case 'revotar': {
      const ids = alive(m).map((s) => s.player.id);
      const top = last.tally!.top;
      const people = top.filter((t) => !t.startsWith('#'));
      const reduce = top.length >= 2;
      const candidates = reduce ? people : ids;
      const declarations = reduce ? top.filter((t) => t.startsWith('#')) : m.vote!.declarations;
      return { ...m, stage: 'votacao', vote: newVote(ids, candidates, declarations, m.vote!.revote + 1) };
    }
    case 'discutir':
      return openDiscussion(m, now, m.options.timer || 60);
    case 'palpite':
      return { ...m, stage: 'chance', guess: { by: last.out!, text: '', right: null } };
    case 'fim':
      return finish(m);
    case 'rodada': {
      const fresh = { ...m, round: m.round + 1, lap: 1, vote: null, emojis: {}, accusers: [], suspect: null };
      return enterPlay({ ...fresh, ...newOrder(fresh, rng) });
    }
  }
}

// ── Palpite final e encerramento ────────────────────────────────────────────

export const writeGuess = (m: Match, text: string): Match => (expect(m, 'chance'), { ...m, guess: { ...m.guess!, text: text.trim() } });

export const judgeGuess = (m: Match, right: boolean): Match => (expect(m, 'chance'), finish({ ...m, guess: { ...m.guess!, right } }));

function finish(m: Match): Match {
  const last = m.log.at(-1);
  const caught = !!last?.outRole && isHostile(last.outRole);
  const group = m.options.format === 'unica' ? caught : standing(m) === 'grupo';
  const side = group && m.guess?.right !== true ? 'grupo' : 'impostores';
  return { ...m, stage: 'resultado', clock: null, outcome: judge(m, side) };
}
