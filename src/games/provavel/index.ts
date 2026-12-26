import type { GameModule } from '../types';
import type { ProvavelOptions } from './card';
import { create, problem, type ProvavelState } from './engine';
import { Recap, View } from './View';

export default { problem, create, View, Recap } satisfies GameModule<ProvavelOptions, ProvavelState>;
