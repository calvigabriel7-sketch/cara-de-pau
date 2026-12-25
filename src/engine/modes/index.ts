import type { BaseModeId, ModeId } from '../types';
import { caos } from './caos';
import { classico } from './classico';
import type { ModeCard, ModeDefinition, ModeGroup } from './definition';
import { desenho } from './desenho';
import { faccoes } from './faccoes';
import { historia } from './historia';
import { invisivel } from './invisivel';
import { local } from './local';
import { mimica } from './mimica';
import { misterioso } from './misterioso';
import { misturadas } from './misturadas';
import { pergunta } from './pergunta';
import { pista } from './pista';
import { roleta } from './roleta';
import { sabedemais } from './sabedemais';

/** Registro dos modos jogáveis. Modo novo entra aqui e em `BaseModeId`. */
export const BASE_MODES: Record<BaseModeId, ModeDefinition> = {
  classico, pista, invisivel, misturadas, pergunta, local, sabedemais, mimica, desenho, historia, misterioso, faccoes,
};

export const MODES: Record<ModeId, ModeCard> = { ...BASE_MODES, caos, roleta };
export const BASE_IDS = Object.keys(BASE_MODES) as BaseModeId[];
export const MODE_IDS = Object.keys(MODES) as ModeId[];

export const MODE_GROUPS: { id: ModeGroup; name: string; modes: ModeId[] }[] = [
  { id: 'classicos', name: 'Clássicos', modes: ['classico', 'pista', 'invisivel', 'misturadas'] },
  { id: 'investigacao', name: 'Investigação', modes: ['pergunta', 'local', 'sabedemais'] },
  { id: 'criativos', name: 'Criativos', modes: ['mimica', 'desenho', 'historia'] },
  { id: 'experimentais', name: 'Experimentais', modes: ['misterioso', 'faccoes', 'caos', 'roleta'] },
];

/** Modos que o Caos pode usar como base: os que aceitam pelo menos três modificadores. */
export const CHAOS_BASES = BASE_IDS.filter((id) => BASE_MODES[id].modifiers.length >= 3);

export type { ModeCard, ModeDefinition, ModeGroup, Paper } from './definition';
