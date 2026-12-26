import type { DuvidoOptions } from './card';
import type { GameModule } from '../types';
import { create, problem, type DuvidoState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<DuvidoOptions, DuvidoState>;
