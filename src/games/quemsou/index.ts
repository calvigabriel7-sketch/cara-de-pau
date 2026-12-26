import type { GameModule } from '../types';
import type { QuemSouOptions } from './card';
import { create, problem, type QuemSouState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<QuemSouOptions, QuemSouState>;
