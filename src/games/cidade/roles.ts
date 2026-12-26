/** Papéis do Cidade Dorme e quantos de cada entram na roda. */
import { list } from '../engine-kit';
import type { CidadeOptions } from './card';

export type Role = 'cidadao' | 'infiltrado' | 'detetive' | 'medico' | 'guardiao' | 'fofoqueiro' | 'bobo';
export type Special = Exclude<Role, 'cidadao'>;
export type Cast = Record<Special, number>;

export const ROLES: Record<Role, { name: string; many: string; does: string; goal: string }> = {
  cidadao: { name: 'Cidadão', many: 'cidadãos', does: 'Observe, converse e vote.', goal: 'Você vence com a cidade.' },
  infiltrado: { name: 'Infiltrado', many: 'infiltrados', does: 'De noite, escolha quem a cidade perde.', goal: 'Você vence quando os infiltrados empatarem com o resto.' },
  detetive: { name: 'Detetive', many: 'detetives', does: 'De noite, descubra se alguém é infiltrado.', goal: 'Você vence com a cidade.' },
  medico: { name: 'Médico', many: 'médicos', does: 'De noite, salve alguém do ataque. Não vale repetir a pessoa na noite seguinte.', goal: 'Você vence com a cidade.' },
  guardiao: { name: 'Guardião', many: 'guardiões', does: 'De noite, guarde outra pessoa. Se atacarem, quem cai é você.', goal: 'Você vence com a cidade.' },
  fofoqueiro: { name: 'Fofoqueiro', many: 'fofoqueiros', does: 'De noite, descubra se alguém tem poder ou dorme a noite toda.', goal: 'Você vence com a cidade.' },
  bobo: { name: 'Bobo da corte', many: 'bobos da corte', does: 'Faça a roda votar em você.', goal: 'Você só vence se sair pelo voto.' },
};

/** Quem fica acordado à noite. É o que o fofoqueiro descobre. */
export const AWAKE: Role[] = ['infiltrado', 'detetive', 'medico', 'guardiao', 'fofoqueiro'];

export const recommended = (n: number) => (n < 7 ? 1 : n < 11 ? 2 : n < 15 ? 3 : n < 19 ? 4 : 5);
/** Os infiltrados nunca começam empatados com o resto. */
export const MAX_INFILTRATORS = (n: number) => Math.max(1, Math.floor((n - 1) / 2));

type Pick_ = Pick<CidadeOptions, 'mode' | 'infiltrators' | 'detectives' | 'doctors' | 'gossips' | 'guardian' | 'jester'>;

/** Elenco para `n` jogadores. No manual, vale o que foi pedido, mesmo que não caiba: `castProblem` avisa. */
export function cast(n: number, o: Pick_): Cast {
  const infiltrado = o.infiltrators ? Math.min(o.infiltrators, MAX_INFILTRATORS(n)) : recommended(n);
  if (o.mode === 'manual') return { infiltrado, detetive: o.detectives, medico: o.doctors, fofoqueiro: o.gossips, guardiao: o.guardian ? 1 : 0, bobo: o.jester ? 1 : 0 };
  const c: Cast = { infiltrado, detetive: 0, medico: 0, fofoqueiro: 0, guardiao: 0, bobo: 0 };
  const full = o.mode === 'completo';
  // Entra nesta ordem enquanto sobrar pelo menos um cidadão comum.
  const queue: [Special, boolean][] = [['detetive', true], ['medico', true], ['fofoqueiro', full && n >= 6], ['bobo', full && n >= 7], ['guardiao', full && n >= 9]];
  for (const [role, ok] of queue) if (ok && total(c) + 1 < n) c[role]++;
  return c;
}

export const total = (c: Cast) => Object.values(c).reduce((a, b) => a + b, 0);

export function castProblem(c: Cast, n: number): string | null {
  if (total(c) > n) return `São ${total(c)} papéis para ${n} pessoas. Tire algum.`;
  return null;
}

/** "2 infiltrados, detetive, médico e 3 cidadãos". */
export function castText(c: Cast, n: number): string {
  const parts = (Object.keys(c) as Special[]).filter((r) => c[r] > 0).map((r) => (c[r] === 1 && r !== 'infiltrado' ? ROLES[r].name.toLowerCase() : `${c[r]} ${c[r] === 1 ? ROLES[r].name.toLowerCase() : ROLES[r].many}`));
  const plain = n - total(c);
  if (plain > 0) parts.push(`${plain} ${plain === 1 ? 'cidadão' : ROLES.cidadao.many}`);
  return `Na roda: ${list(parts)}.`;
}
