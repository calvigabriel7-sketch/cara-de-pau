import { simulateMode } from './simulation';

for (const mode of ['pergunta', 'local', 'sabedemais'] as const) simulateMode(mode);
