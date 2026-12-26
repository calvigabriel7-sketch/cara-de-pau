/**
 * Cidade Dorme. A noite é igual para todos: cada pessoa viva lê o que fazer, escolhe alguém e
 * lê uma resposta. Só o texto do folheto muda. No fim da noite, nesta ordem:
 *
 *   1. valem as proteções (médico e guardião);
 *   2. vem o ataque, no alvo mais escolhido pelos infiltrados;
 *   3. o médico salva o alvo; sem médico, o guardião cai no lugar dele, e o médico ainda pode salvar o guardião;
 *   4. investigação e fofoca já foram respondidas e valem mesmo que a pessoa caia nesta noite.
 */
import { newClock, startClock } from '../../engine/clock';
import { pick, shuffle, type Rng } from '../../engine/rng';
import { NOBODY, type Clock, type Id, type Secret, type Vote } from '../../engine/types';
import { ballotCounts, castBallot, countOne, decideTop, newVote, nextVoter } from '../../engine/voting';
import { at, base, idsOf, list, nameOf, plural } from '../engine-kit';
import type { GameOutcome, GameState, Setup } from '../types';
import { seats, type CidadeOptions } from './card';
import { AWAKE, cast, castProblem, ROLES, type Role, type Special } from './roles';

export interface Night {
  night: number;
  /** Quem os infiltrados atacaram; vazio na noite calma ou se deixaram a cidade em paz. */
  target: Id | null;
  /** Quem não acordou. */
  victim: Id | null;
  saved: boolean;
  /** O guardião entrou na frente. */
  shield: Id | null;
  acts: Record<Id, Id | null>;
}

export interface Day { day: number; out: Id | null; counts: Record<string, number>; tie: boolean }

/** Uma chamada do narrador: quem acorda e o que decide. */
export interface Call { role: Special; by: Id[] }

export interface CidadeState extends GameState<CidadeOptions> {
  stage: 'narrador' | 'papeis' | 'anoitece' | 'noite' | 'amanhece' | 'dia' | 'votacao' | 'veredito' | 'resultado';
  /** Pessoa que conduz, fora do jogo. */
  host: Id | null;
  roles: Record<Id, Role>;
  revealIndex: number;
  /** Quem saiu, na ordem, e como. */
  out: { id: Id; how: 'noite' | 'voto' }[];
  night: number;
  /** De quem é a vez à noite (ou qual chamada do narrador). */
  step: number;
  /** Já escolheu e ainda precisa ler a resposta. */
  told: boolean;
  acts: Record<Id, Id | null>;
  /** Último paciente de cada médico. */
  healed: Record<Id, Id | null>;
  clock: Clock | null;
  vote: Vote | null;
  nights: Night[];
  days: Day[];
}

type Pre = Pick<Setup<CidadeOptions>, 'options' | 'players'>;
export function problem({ options, players }: Pre): string | null {
  const n = seats(options, players.length);
  if (n < 5) return 'Com narrador são pelo menos 6: um conduz e cinco jogam.';
  return castProblem(cast(n, options), n);
}

export function create(s: Setup<CidadeOptions>): CidadeState {
  const no = problem(s);
  if (no) throw new Error(no);
  const g: CidadeState = { ...base('cidade', s, 'papeis'), stage: 'papeis', host: null, roles: {}, revealIndex: 0, out: [], night: 1, step: 0, told: false, acts: {}, healed: {}, clock: null, vote: null, nights: [], days: [] };
  return s.options.narrator === 'pessoa' ? { ...g, stage: 'narrador' } : deal(g, s.rng);
}

/** A roda escolheu quem conduz; `null` sorteia. */
export function chooseHost(g: CidadeState, id: Id | null, rng: Rng): CidadeState {
  at(g, 'narrador');
  const host = id ?? pick(rng, idsOf(g));
  nameOf(g, host);
  return deal({ ...g, host }, rng);
}

function deal(g: CidadeState, rng: Rng): CidadeState {
  const ids = idsOf(g).filter((id) => id !== g.host);
  const c = cast(ids.length, g.options);
  const bag: Role[] = (Object.keys(c) as Special[]).flatMap((r) => Array.from({ length: c[r] }, () => r));
  while (bag.length < ids.length) bag.push('cidadao');
  const mixed = shuffle(rng, bag);
  return { ...g, stage: 'papeis', roles: Object.fromEntries(ids.map((id, i) => [id, mixed[i]!])) };
}

// ── Quem é quem ─────────────────────────────────────────────────────────────

export const playing = (g: CidadeState) => g.players.filter((p) => p.id !== g.host);
export const isOut = (g: CidadeState, id: Id) => g.out.some((o) => o.id === id);
export const living = (g: CidadeState) => playing(g).filter((p) => !isOut(g, p.id));
export const roleOf = (g: CidadeState, id: Id): Role => g.roles[id]!;
const withRole = (g: CidadeState, role: Role) => playing(g).filter((p) => roleOf(g, p.id) === role).map((p) => p.id);
const evil = (g: CidadeState) => living(g).filter((p) => roleOf(g, p.id) === 'infiltrado').map((p) => p.id);
const partners = (g: CidadeState, id: Id) => (g.options.know || g.options.narrator === 'pessoa' ? withRole(g, 'infiltrado').filter((x) => x !== id) : []);

/** O folheto do papel. Todos recebem o mesmo formato: papel, o que faz e como vence. */
export function secretOf(g: CidadeState, id: Id): Secret {
  const r = roleOf(g, id);
  const mates = r === 'infiltrado' ? partners(g, id) : [];
  const several = r === 'infiltrado' && withRole(g, 'infiltrado').length > 1;
  const extra = mates.length ? ` Com você: ${list(mates.map((x) => nameOf(g, x)))}.` : several ? ' Há mais infiltrados, mas vocês não se conhecem.' : '';
  return { role: `Você é ${ROLES[r].name}`, kicker: '', main: ROLES[r].does, note: ROLES[r].goal + extra };
}

export function seen(g: CidadeState): CidadeState {
  at(g, 'papeis');
  const next = g.revealIndex + 1;
  return next < playing(g).length ? { ...g, revealIndex: next } : { ...g, revealIndex: next, stage: 'anoitece' };
}

// ── Noite ───────────────────────────────────────────────────────────────────

export const calm = (g: CidadeState) => g.options.calmFirst && g.night === 1;

export function nightfall(g: CidadeState): CidadeState {
  at(g, 'anoitece');
  return { ...g, stage: 'noite', step: 0, told: false, acts: {}, clock: newClock(g.options.nightTime) };
}

/** Com o celular passando, quem está com ele. */
export const sleeper = (g: CidadeState): Id => living(g)[g.step]!.id;

/** O tempo de cada um só corre depois que a pessoa abre a própria tela. */
export const openTurn = (g: CidadeState, now: number): CidadeState => (g.clock && g.clock.endsAt === null && !g.told ? { ...g, clock: startClock(g.clock, now) } : g);

/** O que a pessoa lê antes de escolher. */
export function orderOf(g: CidadeState, id: Id): Secret {
  const r = roleOf(g, id);
  const say = (main: string, note: string): Secret => ({ role: ROLES[r].name, kicker: '', main, note });
  if (r === 'infiltrado') {
    if (calm(g)) return say('Hoje ninguém ataca', 'Escolha qualquer um, só para constar.');
    const mates = partners(g, id).filter((x) => !isOut(g, x));
    const chosen = mates.filter((x) => g.acts[x]).map((x) => `${nameOf(g, x)} escolheu ${nameOf(g, g.acts[x]!)}`);
    return say('Quem a cidade perde?', chosen.length ? `${list(chosen)}. Vale o mais escolhido.` : mates.length ? `Com você: ${list(mates.map((x) => nameOf(g, x)))}. Vale o mais escolhido.` : 'Escolher a si mesmo deixa a cidade em paz.');
  }
  if (r === 'detetive') return say('Quem você investiga?', 'Você descobre se é infiltrado.');
  if (r === 'medico') {
    const last = g.healed[id];
    return say('Quem você protege?', `${last ? `Ontem foi ${last === id ? 'você' : nameOf(g, last)}: repetir não adianta. ` : ''}${g.options.selfHeal ? 'Pode ser você.' : 'Em você não funciona.'}`);
  }
  if (r === 'guardiao') return say('Quem você guarda?', 'Se atacarem essa pessoa, você cai no lugar dela.');
  if (r === 'fofoqueiro') return say('De quem é a fofoca?', 'Você descobre se essa pessoa tem poder ou dorme a noite toda.');
  if (r === 'bobo') return say('Quem vai votar em você?', 'É só um palpite. Você não age de noite.');
  return say('Quem parece infiltrado?', 'É só um palpite. Você não age de noite.');
}

/** O que a pessoa lê depois de escolher. */
export function answerOf(g: CidadeState, id: Id): Secret {
  const r = roleOf(g, id);
  const t = g.acts[id] ?? null;
  const say = (main: string, note = 'Passe o celular sem comentar.'): Secret => ({ role: ROLES[r].name, kicker: '', main, note });
  if (!t) return say('Você dormiu no ponto', 'O tempo acabou sem escolha.');
  const name = nameOf(g, t);
  if (r === 'infiltrado') return say(calm(g) ? 'Noite de reconhecimento' : roleOf(g, t) === 'infiltrado' && (t === id || partners(g, id).includes(t)) ? 'A cidade fica em paz' : `Alvo: ${name}`);
  if (r === 'detetive') return say(t === id ? 'Você já se conhece' : roleOf(g, t) === 'infiltrado' ? `${name} é infiltrado` : `${name} não é infiltrado`);
  if (r === 'medico') return say(heals(g, id, t) ? (t === id ? 'Você se cuidou' : `${name} dorme sob os seus cuidados`) : 'O remédio não fez efeito');
  if (r === 'guardiao') return say(t === id ? 'Você guardou a própria porta' : `Você está na porta de ${name}`);
  if (r === 'fofoqueiro') return say(t === id ? 'Fofoca sobre você não conta' : AWAKE.includes(roleOf(g, t)) ? `${name} tem poder` : `${name} dorme a noite toda`);
  return say('Palpite guardado');
}

const heals = (g: CidadeState, doctor: Id, t: Id) => (t !== doctor || g.options.selfHeal) && g.healed[doctor] !== t;

/** Registra a escolha. `null` quando o tempo acabou. */
export function act(g: CidadeState, by: Id, target: Id | null): CidadeState {
  at(g, 'noite');
  if (g.host || g.told || sleeper(g) !== by) throw new Error('Não é a vez dessa pessoa');
  if (target && !living(g).some((p) => p.id === target)) throw new Error('Essa pessoa já saiu');
  return { ...g, acts: { ...g.acts, [by]: target }, told: true, clock: null };
}

/** Leu a resposta: passa adiante, ou amanhece. */
export function rest(g: CidadeState, rng: Rng): CidadeState {
  at(g, 'noite');
  if (g.host || !g.told) throw new Error('Falta escolher');
  const next = { ...g, step: g.step + 1, told: false, clock: newClock(g.options.nightTime) };
  return next.step < living(g).length ? next : dawn(next, rng);
}

/** Chamadas do narrador. Papel que já saiu é chamado do mesmo jeito, para ninguém deduzir. */
export function calls(g: CidadeState): Call[] {
  const order: Special[] = ['infiltrado', 'detetive', 'fofoqueiro', 'medico', 'guardiao'];
  return order.flatMap((role): Call[] => {
    const ids = withRole(g, role);
    return role === 'infiltrado' ? [{ role, by: ids }] : ids.map((id) => ({ role, by: [id] }));
  });
}
export const awakeNow = (g: CidadeState, c: Call) => c.by.filter((id) => !isOut(g, id));

export function callAct(g: CidadeState, target: Id | null): CidadeState {
  at(g, 'noite');
  const c = calls(g)[g.step];
  if (!g.host || g.told || !c) throw new Error('Chamada inválida');
  if (target && !living(g).some((p) => p.id === target)) throw new Error('Essa pessoa já saiu');
  const who = awakeNow(g, c);
  return { ...g, acts: { ...g.acts, ...Object.fromEntries(who.map((id) => [id, target])) }, told: true };
}
export function callDone(g: CidadeState, rng: Rng): CidadeState {
  at(g, 'noite');
  if (!g.host || !g.told) throw new Error('Falta escolher');
  const next = { ...g, step: g.step + 1, told: false };
  return next.step < calls(g).length ? next : dawn(next, rng);
}

function dawn(g: CidadeState, rng: Rng): CidadeState {
  const alive = living(g).map((p) => p.id);
  const of = (role: Role) => alive.filter((id) => roleOf(g, id) === role);
  const patients = of('medico').flatMap((id) => (g.acts[id] && heals(g, id, g.acts[id]) ? [g.acts[id]] : []));
  const guards = of('guardiao').filter((id) => g.acts[id] && g.acts[id] !== id);

  let target: Id | null = null;
  if (!calm(g)) {
    const mafia = of('infiltrado');
    // Quem não conhece os parceiros pode mirar num deles sem saber: esse voto também não ataca.
    const aims = mafia.map((id) => g.acts[id]).filter((t): t is Id => !!t && !mafia.includes(t));
    const n = (t: Id) => aims.filter((x) => x === t).length;
    const most = Math.max(0, ...aims.map(n));
    const top = [...new Set(aims)].filter((t) => n(t) === most);
    target = top.length ? pick(rng, top) : null;
  }

  let victim = target;
  let shield: Id | null = null;
  let saved = false;
  if (target) {
    if (patients.includes(target)) [victim, saved] = [null, true];
    else {
      shield = guards.find((id) => g.acts[id] === target) ?? null;
      if (shield) [victim, saved] = patients.includes(shield) ? [null, true] : [shield, true];
    }
  }
  const healed = { ...g.healed, ...Object.fromEntries(of('medico').map((id) => [id, g.acts[id] ?? null])) };
  return {
    ...g, stage: 'amanhece', clock: null, healed, told: false, step: 0,
    out: victim ? [...g.out, { id: victim, how: 'noite' }] : g.out,
    nights: [...g.nights, { night: g.night, target, victim, saved, shield, acts: g.acts }],
  };
}

// ── Dia ─────────────────────────────────────────────────────────────────────

/** Quem já venceu, se alguém venceu. */
export function winnerSide(g: CidadeState): 'cidade' | 'infiltrados' | 'bobo' | null {
  const lastOut = g.days.at(-1)?.out;
  if (g.stage === 'veredito' && lastOut && roleOf(g, lastOut) === 'bobo' && g.options.jesterWin === 'acaba') return 'bobo';
  const bad = evil(g).length;
  if (bad === 0) return 'cidade';
  return bad >= living(g).length - bad ? 'infiltrados' : null;
}

export function wake(g: CidadeState, now: number): CidadeState {
  at(g, 'amanhece');
  if (winnerSide(g)) return finish(g);
  const clock = newClock(g.options.discussion);
  return { ...g, stage: 'dia', clock: clock && startClock(clock, now) };
}

export function openVote(g: CidadeState, among?: Id[]): CidadeState {
  at(g, 'dia', 'veredito');
  const ids = living(g).map((p) => p.id);
  return { ...g, stage: 'votacao', clock: null, vote: newVote({ voters: ids, candidates: among ?? ids, declarations: g.options.abstain && !among ? [NOBODY] : [], revote: among ? 1 : 0 }) };
}

export const voter = (g: CidadeState) => (g.vote ? nextVoter(g.vote) : null);
export function castVote(g: CidadeState, by: Id, target: string): CidadeState {
  at(g, 'votacao');
  if (voter(g) !== by) throw new Error('Não é a vez dessa pessoa');
  const vote = castBallot(g.vote!, by, [target], false);
  const next = { ...g, vote };
  return nextVoter(vote) ? next : close(next, ballotCounts(vote));
}
export const addVote = (g: CidadeState, target: string, delta: 1 | -1): CidadeState => {
  at(g, 'votacao');
  const vote = countOne(g.vote!, target, delta, false);
  return vote === g.vote ? g : { ...g, vote };
};
export const closeCount = (g: CidadeState): CidadeState => (at(g, 'votacao'), close(g, g.vote!.counts));
/** A roda resolveu sem contar votos. */
export const aloud = (g: CidadeState, id: Id | null): CidadeState => {
  at(g, 'votacao');
  if (id && !g.vote!.candidates.includes(id)) throw new Error('Alvo inválido');
  return leave(g, id, {}, false);
};

function close(g: CidadeState, counts: Record<string, number>): CidadeState {
  const v = g.vote!;
  const nobody = counts[NOBODY] ?? 0;
  const best = Math.max(0, ...v.candidates.map((c) => counts[c] ?? 0));
  // "Ninguém" empatado com o mais votado protege a pessoa.
  if (best === 0 || nobody >= best) return leave(g, null, counts, false);
  const t = decideTop(v, counts);
  if (!t.tie) return leave(g, t.decided[0]!, counts, false);
  return leave(g, null, counts, true);
}

function leave(g: CidadeState, id: Id | null, counts: Record<string, number>, tie: boolean): CidadeState {
  return { ...g, stage: 'veredito', days: [...g.days, { day: g.night, out: id, counts, tie }], out: id ? [...g.out, { id, how: 'voto' }] : g.out };
}

/** Empatados na última votação. */
export function tied(g: CidadeState): Id[] {
  const d = g.days.at(-1);
  if (!d?.tie) return [];
  const best = Math.max(...g.vote!.candidates.map((c) => d.counts[c] ?? 0));
  return g.vote!.candidates.filter((c) => (d.counts[c] ?? 0) === best);
}
export type After = 'fim' | 'revota' | 'sorteio' | 'noite';
export function after(g: CidadeState): After {
  if (tied(g).length && g.options.tie === 'sorteio') return 'sorteio';
  if (tied(g).length && g.options.tie === 'revota' && g.vote!.revote === 0) return 'revota';
  return winnerSide(g) ? 'fim' : 'noite';
}

export function follow(g: CidadeState, rng: Rng): CidadeState {
  at(g, 'veredito');
  switch (after(g)) {
    case 'fim': return finish(g);
    case 'revota': return openVote({ ...g, days: g.days.slice(0, -1) }, tied(g));
    case 'sorteio': return leave({ ...g, days: g.days.slice(0, -1) }, pick(rng, tied(g)), g.days.at(-1)!.counts, false);
    default: return { ...g, stage: 'anoitece', night: g.night + 1, vote: null };
  }
}

// ── Fim ─────────────────────────────────────────────────────────────────────

const finish = (g: CidadeState): CidadeState => ({ ...g, stage: 'resultado', clock: null, vote: null, outcome: outcome(g, winnerSide(g)!) });

function outcome(g: CidadeState, side: 'cidade' | 'infiltrados' | 'bobo'): GameOutcome {
  const ids = playing(g).map((p) => p.id);
  const jester = g.out.filter((o) => o.how === 'voto' && roleOf(g, o.id) === 'bobo').map((o) => o.id);
  const team = ids.filter((id) => (side === 'cidade' ? !['infiltrado', 'bobo'].includes(roleOf(g, id)) : side === 'infiltrados' ? roleOf(g, id) === 'infiltrado' : false));
  const winners = [...team, ...jester];
  const names = (role: Role) => list(withRole(g, role).map((id) => nameOf(g, id)));
  const bad = withRole(g, 'infiltrado');
  const highlights: string[] = [];
  if (jester.length && side !== 'bobo') highlights.push(`${nameOf(g, jester[0]!)}, o bobo da corte, conseguiu o que queria e também vence.`);
  const saves = g.nights.filter((n) => n.saved && !n.shield).length;
  const doctors = withRole(g, 'medico');
  if (saves) highlights.push(`${list(doctors.map((id) => nameOf(g, id)))} ${doctors.length > 1 ? 'salvaram' : 'salvou'} ${plural(saves, 'vida', 'vidas')}.`);
  const brave = g.nights.find((n) => n.shield);
  if (brave) highlights.push(`${nameOf(g, brave.shield!)} entrou na frente de ${nameOf(g, brave.target!)}.`);
  const nose = g.nights[0] && !g.host ? ids.filter((id) => ['cidadao', 'bobo'].includes(roleOf(g, id)) && bad.includes(g.nights[0]!.acts[id] ?? '')) : [];
  if (nose.length) highlights.push(`${list(nose.map((id) => nameOf(g, id)))} já desconfiava${nose.length > 1 ? 'm' : ''} certo na primeira noite.`);
  const one = bad.length === 1;
  const text = {
    cidade: ['A cidade acordou', `${names('infiltrado')} ${one ? 'era o infiltrado e foi embora' : 'eram os infiltrados e foram embora'}.`],
    infiltrados: ['A cidade caiu', `${names('infiltrado')} ${one ? 'enganou' : 'enganaram'} todo mundo.`],
    bobo: ['O bobo riu por último', `A roda votou em ${jester.length ? nameOf(g, jester[0]!) : ''}, e era tudo o que o bobo queria.`],
  }[side];
  return {
    title: text[0]!, reason: text[1]!, winners, ranking: [winners, ids.filter((id) => !winners.includes(id))], points: {}, highlights,
    truth: `${one ? 'Infiltrado' : 'Infiltrados'}: ${names('infiltrado')}`, tone: side === 'infiltrados' ? 'queda' : 'vitoria',
    ...(g.host ? { bench: [g.host] } : {}),
  };
}
