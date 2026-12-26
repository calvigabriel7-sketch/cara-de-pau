import type { GameModule } from '../types';
import type { CidadeOptions } from './card';
import { create, problem, type CidadeState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<CidadeOptions, CidadeState>;
