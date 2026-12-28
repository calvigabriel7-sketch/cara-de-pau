/** Formato das configurações, comum aos modos de impostor e aos outros jogos. */
export type OptionValue = string | number | boolean | string[];

export type OptionGroup = 'papeis' | 'conteudo' | 'tempo' | 'votacao' | 'eliminacao' | 'pontos' | 'especiais' | 'ajudas';

/** Títulos das regras avançadas, na ordem em que aparecem. */
export const OPTION_GROUPS: [OptionGroup, string][] = [
  ['papeis', 'Papéis'],
  ['conteudo', 'Dificuldade e conteúdo'],
  ['tempo', 'Vezes e cronômetro'],
  ['votacao', 'Votação'],
  ['eliminacao', 'Eliminação'],
  ['especiais', 'Regras especiais'],
  ['ajudas', 'Ajudas'],
  ['pontos', 'Sorteio e pontos'],
];

type Single = string | number | boolean;
export type Control<O> =
  | { type: 'toggle' }
  | { type: 'choice'; choices: [Single, string][] }
  | { type: 'stepper'; min: number | ((o: O, n: number) => number); max: number | ((o: O, n: number) => number); auto?: (n: number, o: O) => number; zero?: string }
  | { type: 'duration'; presets: number[]; max: number }
  | { type: 'multi'; choices: [string, string][] }
  /** Categorias de conteúdo do jogo, mais as que a turma escreveu. */
  | { type: 'packs' };

export interface OptionMeta<O> {
  label: string;
  help?: string;
  control: Control<O>;
  group: OptionGroup;
  /** Só aparece quando faz sentido com as outras escolhas. */
  when?: (o: O, players: number) => boolean;
  /** Valor que de fato vai valer com esse grupo, quando difere do que ficou salvo. */
  shown?: (o: O, players: number) => number;
}

/** Conjunto pronto de escolhas. Sem mudanças, é o padrão do jogo. */
export interface Preset<O> {
  id: string;
  name: string;
  patch: Partial<O>;
}
