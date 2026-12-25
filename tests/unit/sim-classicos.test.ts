import { simulateMode } from './simulation';

for (const mode of ['classico', 'pista', 'invisivel', 'misturadas'] as const) simulateMode(mode);
