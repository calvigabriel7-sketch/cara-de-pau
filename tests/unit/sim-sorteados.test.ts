import { simulateMode } from './simulation';

for (const mode of ['caos', 'roleta'] as const) simulateMode(mode);
