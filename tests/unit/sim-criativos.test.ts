import { simulateMode } from './simulation';

for (const mode of ['mimica', 'desenho', 'historia'] as const) simulateMode(mode);
