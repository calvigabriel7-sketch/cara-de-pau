import type { GameModule } from '../types';
import type { TelefoneOptions } from './card';
import { create, problem, type TelefoneState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<TelefoneOptions, TelefoneState>;
