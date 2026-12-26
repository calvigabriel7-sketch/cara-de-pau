import type { GameModule } from '../types';
import type { EscolhaOptions } from './card';
import { create, problem, type EscolhaState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<EscolhaOptions, EscolhaState>;
