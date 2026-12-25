import { shuffle, type Rng } from './rng';
import type { MatchOptions, ModifierId } from './types';

export interface ModifierDefinition {
  id: ModifierId;
  name: string;
  /** Regra em uma frase, lida pela roda antes de começar. */
  rule: string;
  conflicts: ModifierId[];
  /** Ajustes que a regra impõe às configurações da partida. */
  apply?: (o: MatchOptions) => Partial<MatchOptions>;
}

const list: ModifierDefinition[] = [
  { id: 'palavraUnica', name: 'Palavra Única', rule: 'Cada dica ou resposta só pode ter uma palavra.', conflicts: ['mimicaRelampago', 'emoji'] },
  { id: 'tresSegundos', name: 'Três Segundos', rule: 'Na sua vez, você tem três segundos. Travou, passou.', conflicts: ['emoji'], apply: () => ({ guided: true, turnTimer: 3 }) },
  { id: 'semRepeticao', name: 'Sem Repetição', rule: 'Palavra que alguém já usou está proibida para o resto da partida.', conflicts: ['mimicaRelampago', 'emoji'] },
  { id: 'mimicaRelampago', name: 'Mímica Relâmpago', rule: 'Ninguém fala: a dica é um gesto só.', conflicts: ['palavraUnica', 'semRepeticao', 'emoji', 'dicaProibida'], apply: () => ({ guided: true }) },
  { id: 'emoji', name: 'Emoji', rule: 'A dica é dada na tela, com até três emojis. Sem explicar.', conflicts: ['palavraUnica', 'semRepeticao', 'mimicaRelampago', 'dicaProibida', 'tresSegundos'], apply: () => ({ guided: true, turnTimer: 0 }) },
  { id: 'interrogatorio', name: 'Interrogatório', rule: 'Depois das dicas, alguém sorteado responde às perguntas de todos por um minuto.', conflicts: [], apply: () => ({ guided: true }) },
  { id: 'ordemMaluca', name: 'Ordem Maluca', rule: 'A ordem de quem fala é sorteada de novo a cada volta.', conflicts: [], apply: (o) => ({ guided: true, shuffleOrder: true, laps: Math.max(2, o.laps) }) },
  { id: 'dicaProibida', name: 'Dica Proibida', rule: 'Uma palavra comum do tema está proibida. Falou, perdeu a vez.', conflicts: ['mimicaRelampago', 'emoji'] },
  { id: 'acusacaoFinal', name: 'Acusação Final', rule: 'Três voltas inteiras de dicas e uma única votação no fim.', conflicts: [], apply: () => ({ guided: true, format: 'unica', laps: 3 }) },
];

export const MODIFIERS = Object.fromEntries(list.map((m) => [m.id, m])) as Record<ModifierId, ModifierDefinition>;

export const INTENSITY: Record<MatchOptions['chaosIntensity'], number> = { leve: 1, moderada: 2, caotica: 3 };

const clash = (a: ModifierId, b: ModifierId) => MODIFIERS[a].conflicts.includes(b) || MODIFIERS[b].conflicts.includes(a);

/** Sorteia modificadores sem contradição entre si. Pode devolver menos que `count`. */
export function drawModifiers(rng: Rng, available: ModifierId[], count: number): ModifierId[] {
  const out: ModifierId[] = [];
  for (const m of shuffle(rng, available)) {
    if (out.length === count) break;
    if (!out.some((x) => clash(x, m))) out.push(m);
  }
  return out;
}

export const applyModifiers = (o: MatchOptions, mods: ModifierId[]): MatchOptions =>
  mods.reduce((acc, id) => ({ ...acc, ...MODIFIERS[id].apply?.(acc) }), o);
