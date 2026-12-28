import type { GameModule } from '../types';
import type { SabendoOptions } from './card';
import { create, problem } from './engine';
import type { SabendoState } from './types';
import { Podium, Recap } from './ui/End';
import { View } from './View';

export default { problem, create, View, Podium, Recap } satisfies GameModule<SabendoOptions, SabendoState>;
