import type { GameModule } from '../types';
import type { VerdadeOptions } from './card';
import { create, problem, type VerdadeState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<VerdadeOptions, VerdadeState>;
