import { BASE_MODES } from './modes';
import type { Id, Match, Outcome, RoleId, Seat } from './types';

const HOSTILE: RoleId[] = ['impostor', 'infiltrado', 'blefador', 'sabichao'];
export const isHostile = (role: RoleId) => HOSTILE.includes(role);

export const seatOf = (m: Match, id: Id): Seat => {
  const s = m.seats.find((x) => x.player.id === id);
  if (!s) throw new Error(`Jogador ${id} não está na partida`);
  return s;
};

export const alive = (m: Match) => m.seats.filter((s) => s.alive);

export const roleName = (role: RoleId, m: Match): string =>
  ({
    comum: 'Do grupo', impostor: 'Impostor', infiltrado: 'Infiltrado', blefador: 'Blefador', sabichao: 'Sabia demais',
    faccaoA: `Facção ${m.content.truth}`, faccaoB: `Facção ${m.content.alt}`,
  })[role];

export type Standing = 'grupo' | 'impostores' | null;

/** Quem já venceu, olhando só para quem continua na roda. */
export function standing(m: Match): Standing {
  const live = alive(m);
  const hostile = live.filter((s) => isHostile(s.role)).length;
  if (hostile === 0) return 'grupo';
  if (hostile >= live.length - hostile) return 'impostores';
  return null;
}

const list = (names: string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`);

/** Quem jogou a rodada atual, incluindo quem saiu nela. */
export const inRound = (m: Match) => m.seats.filter((s) => s.alive || m.log.some((l) => l.number === m.round && l.outs.includes(s.player.id)));

/** Resultado padrão dos modos com eliminação. */
function judgeElimination(m: Match, side: 'grupo' | 'impostores'): Outcome {
  const hostile = m.seats.filter((s) => isHostile(s.role));
  const common = m.seats.filter((s) => !isHostile(s.role));
  const names = (seats: Seat[]) => list(seats.map((s) => s.player.name));
  const caught = hostile.filter((s) => !s.alive);
  const free = hostile.filter((s) => s.alive);
  const many = free.length > 1;
  const single = m.options.format === 'unica';
  const guessed = m.guess?.right === true;
  const points: Record<Id, number> = {};

  if (side === 'grupo') {
    for (const s of common) {
      const hit = m.log.some((l) => l.ballots[s.player.id]?.some((t) => isHostile(m.seats.find((x) => x.player.id === t)?.role ?? 'comum')));
      points[s.player.id] = 2 + (hit ? 1 : 0);
    }
  } else {
    for (const s of hostile) points[s.player.id] = 3 + (s.alive ? 1 : 0);
  }

  const reason =
    side === 'grupo' ? `A roda pegou ${hostile.length > 1 ? 'todos: ' : ''}${names(hostile)}.`
      : guessed ? `A roda pegou ${names(hostile)}, mas o palpite final acertou o segredo.`
      : single && caught.length ? `A roda pegou ${names(caught)}, mas ${names(free)} ${many ? 'escaparam' : 'escapou'}.`
      : single ? `${names(free)} ${many ? 'enganaram' : 'enganou'} a roda inteira.`
      : `${names(free)} ${many ? 'aguentaram' : 'aguentou'} até não dar mais para virar.`;

  return {
    winner: side,
    title: side === 'grupo' ? 'A farsa caiu' : guessed ? 'Palpite salvador' : many ? 'Caras de pau' : 'Que cara de pau',
    reason,
    winners: (side === 'grupo' ? common : hostile).map((s) => s.player.id),
    points,
    highlights: [],
  };
}

/** Curiosidades tiradas dos votos secretos. */
function highlights(m: Match): string[] {
  const out: string[] = [];
  const name = (id: Id) => seatOf(m, id).player.name;
  const votes = m.log.flatMap((l) => Object.entries(l.ballots).flatMap(([by, ts]) => ts.filter((t) => !t.startsWith('#')).map((to) => ({ by, to }))));
  // Votos somados na tela não dizem de quem vieram, mas contam para quem recebeu.
  const received = new Map<Id, number>();
  for (const l of m.log) for (const [to, n] of Object.entries(l.tally?.counts ?? {})) if (n > 0 && !to.startsWith('#')) received.set(to, (received.get(to) ?? 0) + n);
  if (BASE_MODES[m.base].ballot !== 'faccao' && received.size) {
    const hits = votes.filter((v) => isHostile(seatOf(m, v.to).role) && !isHostile(seatOf(m, v.by).role));
    const hostile = m.seats.filter((s) => isHostile(s.role));
    const lone = [...new Set(hits.map((v) => v.by))];
    if (lone.length === 1) out.push(`Só ${name(lone[0]!)} desconfiou da pessoa certa.`);
    const ghost = hostile.find((s) => !received.has(s.player.id));
    if (ghost && hostile.length < m.seats.length) out.push(`${ghost.player.name} não recebeu nenhum voto.`);
    const victim = [...received].filter(([id]) => !isHostile(seatOf(m, id).role)).sort((a, b) => b[1] - a[1])[0];
    if (victim && victim[1] >= 2) out.push(`${name(victim[0])} levou ${victim[1]} votos sem dever nada.`);
    const traitor = votes.find((v) => isHostile(seatOf(m, v.by).role) && isHostile(seatOf(m, v.to).role) && v.by !== v.to);
    if (traitor && hostile.length < m.seats.length) out.push(`${name(traitor.by)} votou em ${name(traitor.to)}, do mesmo lado.`);
  }
  const first = m.log.find((l) => l.outs.length)?.outs[0];
  if (m.options.format === 'eliminacao' && first && !isHostile(seatOf(m, first).role)) out.push(`A primeira pessoa a sair foi ${name(first)}, que era inocente.`);
  if (m.guess?.right === false && m.guess.text) out.push(`Palpite final de ${name(m.guess.by)}: "${m.guess.text}".`);
  return out.slice(0, 3);
}

export function judge(m: Match, side: 'grupo' | 'impostores' = 'impostores'): Outcome {
  const outcome = BASE_MODES[m.base].judge?.(m) ?? judgeElimination(m, side);
  return {
    ...outcome,
    points: m.options.scoring ? outcome.points : {},
    highlights: [...outcome.highlights, ...highlights(m)].slice(0, 3),
  };
}
