import type { WordEntry } from '../../engine/content-types';
import { parseCategory, type RawCategory } from '../parse';
import { PARTE_A } from './a';
import { PARTE_B } from './b';
import { PARTE_C } from './c';
import { PARTE_D } from './d';
import { PARTE_E } from './e';

export const RAW_CATEGORIES: RawCategory[] = [...PARTE_A, ...PARTE_B, ...PARTE_C, ...PARTE_D, ...PARTE_E];
export const WORDS: WordEntry[] = RAW_CATEGORIES.flatMap(parseCategory);
