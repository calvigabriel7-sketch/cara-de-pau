/**
 * Máquina de estados da partida. Toda função recebe uma partida e devolve outra, sem
 * tocar em relógio, armazenamento ou tela: quem chama informa a hora e a aleatoriedade.
 */
import type { ContentSource } from './content-types';
import { extendClock, newClock, pauseClock, startClock } from './clock';
import { maxImpostors, questionChain, type DrawMemory } from './draw';
import { BASE_MODES, CHAOS_BASES, MODES } from './modes';
import { impostorCount } from './modes/shared';
import { applyModifiers, drawModifiers, INTENSITY } from './modifiers';
import { alive, isHostile, judge, seatOf, standing } from './outcome';
import { pick, shuffle, uid, type Rng } from './rng';
import {
  EVERYBODY, NOBODY,
  type BaseModeId, type Id, type Match, type MatchOptions, type ModeId, type ModifierId, type Player, type Stroke, type Tally, type Vote,
} from './types';
import { ballotCounts, castBallot, countOne, decideScenario, decideTop, newVote, nextVoter } from './voting';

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
    const { chaosIntensity, chaosMods } = input.optionsFor('caos');
    const allowed = BASE_MODES[base].modifiers.filter((id) => chaosMods.includes(id));
    modifiers = drawModifiers(rng, allowed.length ? allowed : BASE_MODES[base].modifiers, INTENSITY[chaosIntensity]);
    // As regras malucas mexem nas vezes, então quem conduz é sempre o app.
    options = { ...applyModifiers(input.optionsFor(base), modifiers), askOrder: 'sorteada' };
  } else {
    base = mode as BaseModeId;
    options = input.optionsFor(base);
  }

  const deal = BASE_MODES[base].deal({ players, options, source: input.source, recent: options.avoidRepeats ? input.recent : [], memory: input.memory, rng });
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

/**
 * Ordem da rodada: começa em alguém sorteado e segue a roda, ou é toda embaralhada. Quando o
 * impostor não pode começar, a primeira vez da rodada vai para um inocente.
 */
function newOrder(m: Match, rng: Rng, opening = true): Pick<Match, 'order' | 'targets' | 'turn'> {
  const live = alive(m);
  const ids = live.map((s) => s.player.id);
  const innocent = live.filter((s) => !isHostile(s.role)).map((s) => s.player.id);
  const first = opening && !m.options.impostorStarts && innocent.length ? pick(rng, innocent) : pick(rng, ids);
  let order: Id[];
  if (m.options.shuffleOrder) order = [first, ...shuffle(rng, ids.filter((id) => id !== first))];
  else {
    const start = ids.indexOf(first);
    order = [...ids.slice(start), ...ids.slice(0, start)];
  }
  // Ordem livre: só a primeira pessoa é conhecida; cada resposta decide a vez seguinte.
  if (freeAsking(m)) return { order: [first], turn: 0, targets: [] };
  return { order, turn: 0, targets: m.base === 'local' ? questionChain(rng, order) : [] };
}

/** Local Secreto em que quem respondeu escolhe para quem perguntar. */
export const freeAsking = (m: Pick<Match, 'base' | 'options'>) => m.base === 'local' && m.options.askOrder === 'livre';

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
  const after = m.seats.findIndex((s, i) => i > m.revealIndex && s.alive);
  if (after >= 0) return { ...next, revealIndex: after };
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

/** Quem está na vez escolhe a quem perguntar (ordem livre). */
export function askWhom(m: Match, target: Id): Match {
  expect(m, 'turnos');
  if (!freeAsking(m)) throw new Error('A ordem é do app');
  if (target === currentPlayer(m).id || !alive(m).some((s) => s.player.id === target)) throw new Error('Alvo inválido');
  return { ...m, targets: [...m.targets.slice(0, m.turn), target] };
}

export function nextTurn(m: Match, rng: Rng, now: number): Match {
  expect(m, 'turnos', 'desenho');
  const clock = newClock(m.options.turnTimer);
  const turnFrom = m.strokes.length;
  if (freeAsking(m)) {
    const next = m.targets[m.turn];
    if (!next) throw new Error('Falta escolher quem responde');
    if (m.turn + 1 < alive(m).length) return { ...m, order: [...m.order, next], turn: m.turn + 1, clock };
    return m.lap < m.options.laps ? { ...m, order: [next], targets: [], turn: 0, lap: m.lap + 1, clock } : endTurns(m, rng, now);
  }
  if (m.turn + 1 < m.order.length) return { ...m, turn: m.turn + 1, clock, turnFrom };
  if (m.lap < m.options.laps) {
    const again = m.modifiers.includes('ordemMaluca') || m.base === 'local' ? newOrder(m, rng, false) : { turn: 0 };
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

const hostileLeft = (m: Match) => alive(m).filter((s) => isHostile(s.role)).length;

/** Quantos saem e quantos nomes cada um marca nesta votação. */
function voteSize(m: Match, people: number): Pick<Vote, 'slots' | 'limit'> {
  const { ballot } = BASE_MODES[m.base];
  if (ballot === 'faccao' || (ballot === 'cenario' && m.options.multiAccuse)) return { slots: 1, limit: people };
  if (ballot === 'cenario' || m.options.format === 'eliminacao') return { slots: 1, limit: 1 };
  const slots = hostileLeft(m);
  // Quantidade secreta: o limite é o máximo possível, para não contar quantos são.
  const most = m.options.randomCount ? impostorCount(m.seats.length, m.options) : maxImpostors(m.seats.length);
  const limit = m.options.secretCount ? Math.max(slots, most) : slots;
  return { slots, limit: Math.min(limit, people - 1) };
}

export function openVote(m: Match): Match {
  expect(m, 'discussao', 'mural', 'turnos', 'interrogatorio');
  const ids = alive(m).map((s) => s.player.id);
  const declarations = BASE_MODES[m.base].ballot === 'cenario' ? [NOBODY, EVERYBODY] : [];
  return { ...m, stage: 'votacao', clock: null, vote: newVote({ voters: ids, candidates: ids, declarations, ...voteSize(m, ids.length) }) };
}

const decide = (m: Match, counts: Record<string, number>): Tally =>
  BASE_MODES[m.base].ballot === 'cenario' ? decideScenario(m.vote!, counts) : decideTop(m.vote!, counts);

/** Voto secreto, um por pessoa. O último fecha a votação. */
export function cast(m: Match, voter: Id, targets: string[]): Match {
  expect(m, 'votacao');
  const vote = castBallot(m.vote!, voter, targets, m.options.selfVote);
  const next = { ...m, vote };
  if (nextVoter(vote)) return next;
  if (BASE_MODES[m.base].ballot === 'faccao') return finish({ ...next, log: [...m.log, { number: m.round, tally: null, ballots: vote.ballots, outs: [] }] });
  return settle(next, decide(next, ballotCounts(vote)));
}

/** Um voto a mais ou a menos na soma feita em voz alta. */
export function countVote(m: Match, target: string, delta: 1 | -1): Match {
  expect(m, 'votacao');
  const vote = countOne(m.vote!, target, delta, m.options.selfVote);
  return vote === m.vote ? m : { ...m, vote };
}

export const closeCount = (m: Match): Match => (expect(m, 'votacao'), settle(m, decide(m, m.vote!.counts)));

/** Decisão tomada em voz alta, do mais para o menos votado. Lista vazia = a roda não chegou a um acordo. */
export function decideAloud(m: Match, targets: string[]): Match {
  expect(m, 'votacao');
  const v = m.vote!;
  const valid = [...v.candidates, ...v.declarations];
  if (targets.some((t) => !valid.includes(t))) throw new Error('Alvo inválido');
  if (targets.length > v.limit || (targets.length > 1 && targets.some((t) => t.startsWith('#')))) throw new Error('Alvos demais');
  const scenario = BASE_MODES[m.base].ballot === 'cenario';
  return settle(m, { counts: {}, decided: scenario ? targets : [...v.kept, ...targets.slice(0, v.slots)], tied: [], tie: targets.length === 0 });
}

const tiesInRound = (m: Match) => m.log.filter((l) => l.number === m.round && l.tally?.tie).length;

/** Empate que ainda vai a desempate. O segundo na mesma rodada já não vai. */
const unsettled = (m: Match) => m.log.at(-1)!.tally?.tie === true && m.options.tie !== 'ninguem' && tiesInRound(m) < 2;

function settle(m: Match, tally: Tally, direct = false): Match {
  const entry = { number: m.round, tally, ballots: m.vote?.ballots ?? {}, outs: [] as Id[], ...(direct ? { direct } : {}) };
  const next: Match = { ...m, stage: 'apuracao', clock: null, log: [...m.log, entry] };
  if (BASE_MODES[m.base].ballot !== 'eliminacao' || unsettled(next)) return next;
  const outs = tally.decided;
  return {
    ...next,
    seats: m.seats.map((s) => (outs.includes(s.player.id) ? { ...s, alive: false } : s)),
    log: [...m.log, { ...entry, outs }],
  };
}

/** Acusação direta no Local Secreto: cada pessoa pode fazer uma por rodada. */
export function accuse(m: Match, by: Id, target: Id, agreed: boolean): Match {
  expect(m, 'turnos', 'discussao');
  if (m.accusers.includes(by)) throw new Error('Essa pessoa já acusou');
  if (by === target) throw new Error('Não dá para se acusar');
  const next = { ...m, accusers: [...m.accusers, by] };
  if (!agreed) return next;
  const vote = { ...newVote({ voters: [by], candidates: [target] }), ballots: { [by]: [target] } };
  return settle({ ...next, vote }, { counts: {}, decided: [target], tied: [], tie: false }, true);
}

/** O que acontece ao sair da tela de apuração. */
export type NextStep = 'revotar' | 'discutir' | 'seguir' | 'palpite' | 'fim' | 'rodada';

export function nextStep(m: Match): NextStep {
  if (unsettled(m)) return m.options.tie as 'revotar' | 'discutir';
  if (BASE_MODES[m.base].ballot === 'cenario') return 'fim';
  const last = m.log.at(-1)!;
  if (m.options.format === 'unica') {
    if (hostileLeft(m) === 0) return m.options.finalGuess ? 'palpite' : 'fim';
    // Acusação certeira com mais impostores à solta: a partida segue até a votação.
    return last.direct && isHostile(seatOf(m, last.outs[0]!).role) ? 'seguir' : 'fim';
  }
  const side = standing(m);
  if (side === null) return 'rodada';
  return side === 'grupo' && m.options.finalGuess ? 'palpite' : 'fim';
}

/** Conteúdo disponível para os modos que trocam de pergunta a cada rodada. */
export type Supply = Pick<MatchInput, 'source' | 'recent'>;

export function proceed(m: Match, rng: Rng, now: number, supply?: Supply): Match {
  expect(m, 'apuracao');
  const last = m.log.at(-1)!;
  switch (nextStep(m)) {
    case 'revotar': {
      const v = m.vote!;
      const ids = alive(m).map((s) => s.player.id);
      const { tied, decided } = last.tally!;
      const again = { voters: ids, revote: v.revote + 1 };
      if (tied.length < 2) return { ...m, stage: 'votacao', vote: newVote({ ...again, candidates: v.candidates, declarations: v.declarations, slots: v.slots, limit: v.limit, kept: v.kept }) };
      const candidates = tied.filter((t) => !t.startsWith('#'));
      const slots = v.slots - (decided.length - v.kept.length);
      const limit = BASE_MODES[m.base].ballot === 'cenario' ? (v.limit > 1 ? Math.max(1, candidates.length) : 1) : m.options.secretCount ? Math.min(v.limit, tied.length - 1) : slots;
      return { ...m, stage: 'votacao', vote: newVote({ ...again, candidates, declarations: tied.filter((t) => t.startsWith('#')), slots, limit, kept: decided }) };
    }
    case 'discutir':
      return openDiscussion(m, now, m.options.timer || 60);
    case 'seguir':
      return openDiscussion(m, now);
    case 'palpite':
      return { ...m, stage: 'chance', guess: { by: last.outs.find((id) => isHostile(seatOf(m, id).role))!, text: '', right: null } };
    case 'fim':
      return finish(m);
    case 'rodada':
      return nextRound(m, rng, supply);
  }
}

function nextRound(m: Match, rng: Rng, supply?: Supply): Match {
  const fresh = { ...m, round: m.round + 1, lap: 1, vote: null, emojis: {}, accusers: [], suspect: null, turnFrom: m.strokes.length };
  const next = { ...fresh, ...newOrder(fresh, rng) };
  const { renew } = BASE_MODES[m.base];
  if (!renew) return enterPlay(next);
  if (!supply) throw new Error('Falta de onde tirar a pergunta nova');

  const past = [...(m.past ?? []), { number: m.round, contentId: m.content.id, truth: m.content.truth, alt: m.content.alt, answers: m.answers }];
  const live = alive(m);
  const { seats, content } = renew(
    { players: live.map((s) => s.player), options: m.options, source: supply.source, recent: [...(m.options.avoidRepeats ? supply.recent : []), ...past.map((p) => p.contentId)], memory: { drought: {} }, rng },
    live.filter((s) => isHostile(s.role)).map((s) => s.player.id),
  );
  return {
    ...next, past, content, answers: {}, clock: null,
    seats: m.seats.map((s) => seats.find((x) => x.player.id === s.player.id) ?? s),
    stage: 'revelacao',
    revealIndex: m.seats.findIndex((s) => s.alive),
  };
}

// ── Palpite final e encerramento ────────────────────────────────────────────

export const writeGuess = (m: Match, text: string): Match => (expect(m, 'chance'), { ...m, guess: { ...m.guess!, text: text.trim() } });

export const triesLeft = (m: Match) => m.options.guessTries - (m.guess?.missed?.length ?? 0);

/** A roda diz se o palpite vale. Errado com tentativa sobrando, a pessoa tenta de novo. */
export function judgeGuess(m: Match, right: boolean): Match {
  expect(m, 'chance');
  const g = m.guess!;
  if (!right && triesLeft(m) > 1) return { ...m, guess: { ...g, text: '', missed: [...(g.missed ?? []), g.text] } };
  return finish({ ...m, guess: { ...g, right } });
}

function finish(m: Match): Match {
  const side = standing(m) === 'grupo' && m.guess?.right !== true ? 'grupo' : 'impostores';
  return { ...m, stage: 'resultado', clock: null, outcome: judge(m, side) };
}
