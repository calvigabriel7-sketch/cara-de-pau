import type { GameModule } from '../types';
import type { EuNuncaOptions } from './card';
import { create, problem, type EuNuncaState } from './engine';
import { View } from './View';

export default { problem, create, View } satisfies GameModule<EuNuncaOptions, EuNuncaState>;
