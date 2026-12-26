import type { GameModule } from '../types';
import type { ProibidaOptions } from './card';
import { create, problem, type ProibidaState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<ProibidaOptions, ProibidaState>;
