import type { GameModule } from '../types';
import type { AmigosOptions } from './card';
import { create, problem, type AmigosState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<AmigosOptions, AmigosState>;
