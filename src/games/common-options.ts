import type { OptionMeta } from '../engine/option-types';

/** Configurações que se repetem entre jogos. Cada ficha escolhe as que servem. */
export const packs = <O extends { packs: string[] }>(label = 'Categorias'): OptionMeta<O> => ({ group: 'conteudo', label, control: { type: 'packs' } });
export const difficulty = <O extends { difficulty: string }>(): OptionMeta<O> => ({ group: 'conteudo', label: 'Dificuldade', control: { type: 'choice', choices: [['misturado', 'Misturada'], ['facil', 'Fácil'], ['medio', 'Média'], ['dificil', 'Difícil']] } });
export const order = <O extends { shuffleOrder: boolean }>(): OptionMeta<O> => ({ group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } });
export const scoring = <O extends { scoring: boolean }>(help?: string): OptionMeta<O> => ({ group: 'pontos', label: 'Contar pontos', ...(help ? { help } : {}), control: { type: 'toggle' } });
export type Level = 'misturado' | 'facil' | 'medio' | 'dificil';
