import { maxImpostors, recommendedImpostors } from './draw';
import { BASE_MODES, CHAOS_BASES, MODES } from './modes';
import { impostorCount } from './modes/shared';
import type { MatchOptions, ModeId, OptionKey } from './types';

export const DEFAULT_OPTIONS: MatchOptions = {
  impostors: 0,
  secretCount: false,
  infiltrators: 1,
  bluffers: 1,
  clueLevel: 'media',
  difficulty: 'misturado',
  laps: 1,
  timer: 120,
  turnTimer: 0,
  strokeLimit: 0,
  voting: 'contagem',
  selfVote: false,
  tie: 'revotar',
  format: 'unica',
  finalGuess: false,
  revealRoles: true,
  impostorsKnow: false,
  awareImpostor: false,
  shuffleOrder: false,
  guided: false,
  balanced: true,
  scoring: true,
  answerMode: 'individual',
  placeRoles: false,
  mimicVariant: 'sem',
  drawClue: false,
  scenarios: ['nenhum', 'um', 'dois', 'varios', 'todos'],
  multiAccuse: false,
  factionSplit: 'equilibrado',
  chaosIntensity: 'moderada',
  chaosBases: ['classico', 'pista', 'invisivel', 'local', 'mimica'],
  rouletteModes: ['classico', 'pista', 'invisivel', 'pergunta', 'local', 'sabedemais', 'mimica', 'desenho', 'misterioso'],
};

/** Preferências da roda: mudar em um modo muda em todos. O resto é guardado por modo. */
export const SHARED_KEYS: OptionKey[] = ['voting', 'selfVote', 'tie', 'timer', 'difficulty', 'shuffleOrder', 'balanced', 'scoring'];

export type PerMode = Partial<Record<ModeId, Partial<MatchOptions>>>;

export function resolveOptions(mode: ModeId, shared: Partial<MatchOptions>, perMode: PerMode): MatchOptions {
  const card = MODES[mode];
  return { ...DEFAULT_OPTIONS, ...card.defaults, ...shared, ...perMode[mode], ...card.forced };
}

type Value = string | number | boolean;
export type Control =
  | { type: 'toggle' }
  | { type: 'choice'; choices: [Value, string][] }
  | { type: 'stepper'; min: number; max: (o: MatchOptions, n: number) => number; auto?: (n: number) => number }
  | { type: 'duration'; presets: number[]; max: number }
  | { type: 'multi'; choices: [string, string][] };

export interface OptionMeta {
  label: string;
  help?: string;
  control: Control;
  /** Fica dentro de "Mais regras". */
  advanced?: boolean;
  /** Só aparece quando faz sentido com as outras escolhas. */
  when?: (o: MatchOptions, players: number) => boolean;
}

const impostors = (o: MatchOptions, n: number) => impostorCount(n, o);

export const OPTIONS: Record<OptionKey, OptionMeta> = {
  impostors: { label: 'Impostores', control: { type: 'stepper', min: 1, max: (_, n) => maxImpostors(n), auto: recommendedImpostors } },
  secretCount: { label: 'Quantidade secreta', help: 'O app sorteia de 1 até o número acima e não conta quantos são.', control: { type: 'toggle' }, advanced: true, when: (o, n) => impostors(o, n) > 1 },
  infiltrators: { label: 'Infiltrados', help: 'Recebem uma palavra parecida, sem saber.', control: { type: 'stepper', min: 0, max: (o, n) => maxImpostors(n) - o.bluffers } },
  bluffers: { label: 'Blefadores', help: 'Ficam sem palavra, e sabem disso.', control: { type: 'stepper', min: 0, max: (o, n) => maxImpostors(n) - o.infiltrators } },
  clueLevel: {
    label: 'Pista do impostor',
    control: { type: 'choice', choices: [['nenhuma', 'Nenhuma'], ['vaga', 'Vaga'], ['media', 'Média'], ['categoria', 'Categoria'], ['especifica', 'Específica']] },
  },
  difficulty: { label: 'Dificuldade', control: { type: 'choice', choices: [['misturado', 'Misturada'], ['facil', 'Fácil'], ['medio', 'Média'], ['dificil', 'Difícil']] } },
  laps: { label: 'Voltas', help: 'Quantas vezes cada um fala antes da discussão.', control: { type: 'stepper', min: 1, max: () => 5 } },
  timer: { label: 'Tempo de discussão', control: { type: 'duration', presets: [0, 30, 60, 120, 180, 300], max: 1800 } },
  turnTimer: { label: 'Tempo por vez', control: { type: 'duration', presets: [0, 5, 10, 15, 20, 30, 60], max: 300 }, advanced: true, when: (o) => o.guided },
  strokeLimit: { label: 'Traços por vez', control: { type: 'choice', choices: [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [0, 'Livre']] } },
  voting: { label: 'Votação', help: 'No app: digam os votos e o app soma. Secreta: o celular passa e cada um vota escondido. Só marcar: a roda decide e marca os nomes.', control: { type: 'choice', choices: [['contagem', 'No app'], ['digital', 'Secreta'], ['verbal', 'Só marcar']] } },
  selfVote: { label: 'Votar em si mesmo', control: { type: 'toggle' }, advanced: true, when: (o) => o.voting !== 'verbal' },
  tie: { label: 'Se der empate', control: { type: 'choice', choices: [['revotar', 'Nova votação'], ['discutir', 'Mais discussão'], ['ninguem', 'Ninguém sai']] }, advanced: true },
  format: { label: 'Quem sai', help: 'De uma vez: uma votação só, e saem os mais votados, um para cada impostor. Um por rodada: sai um, e a roda continua.', control: { type: 'choice', choices: [['unica', 'De uma vez'], ['eliminacao', 'Um por rodada']] } },
  finalGuess: { label: 'Palpite final', help: 'Se a roda pegar todos, os impostores ainda vencem se adivinharem o segredo.', control: { type: 'toggle' } },
  revealRoles: { label: 'Mostrar papel de quem sai', help: 'Desligado, os papéis só aparecem no fim.', control: { type: 'toggle' }, advanced: true, when: (o) => o.format === 'eliminacao' },
  impostorsKnow: { label: 'Impostores se conhecem', control: { type: 'toggle' }, advanced: true, when: (o, n) => impostors(o, n) > 1 && !(o.mimicVariant === 'diferente') },
  awareImpostor: { label: 'Impostor sabe que é', help: 'Ele é avisado de que recebeu algo diferente do grupo.', control: { type: 'toggle' } },
  shuffleOrder: { label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' }, advanced: true },
  guided: { label: 'App passa a vez', help: 'Mostra de quem é a vez, um por um.', control: { type: 'toggle' }, advanced: true },
  balanced: { label: 'Sorteio equilibrado', help: 'Quem está há tempo sem papel especial tem um pouco mais de chance. Desligado, cada partida é independente.', control: { type: 'toggle' }, advanced: true },
  scoring: { label: 'Contar pontos', control: { type: 'toggle' }, advanced: true },
  answerMode: { label: 'Respostas', help: 'No celular: cada um digita a sua. Em voz alta: uma pessoa anota as de todos.', control: { type: 'choice', choices: [['individual', 'No celular'], ['responsavel', 'Em voz alta']] } },
  placeRoles: { label: 'Função para cada um', help: 'Além do lugar, cada jogador recebe um papel típico dali.', control: { type: 'toggle' } },
  mimicVariant: { label: 'O impostor recebe', control: { type: 'choice', choices: [['sem', 'Nada'], ['pista', 'Uma pista'], ['diferente', 'Outra ação']] } },
  drawClue: { label: 'Pista para o impostor', control: { type: 'toggle' } },
  scenarios: { label: 'O que pode acontecer', control: { type: 'multi', choices: [['nenhum', 'Nenhum impostor'], ['um', 'Um'], ['dois', 'Dois'], ['varios', 'Três ou mais'], ['todos', 'Todo mundo']] } },
  multiAccuse: { label: 'Acusar vários', help: 'O grupo pode acusar mais de um, mas só vence com a lista exata.', control: { type: 'toggle' } },
  factionSplit: { label: 'Divisão', control: { type: 'choice', choices: [['equilibrado', 'Meio a meio'], ['assimetrico', 'Desigual']] }, when: (_, n) => n >= 6 },
  chaosIntensity: { label: 'Intensidade', control: { type: 'choice', choices: [['leve', 'Leve'], ['moderada', 'Moderada'], ['caotica', 'Caótica']] } },
  chaosBases: { label: 'Modos que podem sair', control: { type: 'multi', choices: CHAOS_BASES.map((id) => [id, BASE_MODES[id].name]) } },
  rouletteModes: { label: 'Modos na roleta', control: { type: 'multi', choices: [...Object.values(BASE_MODES).map((m): [string, string] => [m.id, m.name]), ['caos', 'Caos']] } },
};

/** Configurações visíveis agora, dado o modo, as escolhas e o tamanho do grupo. */
export const visibleOptions = (mode: ModeId, o: MatchOptions, players: number): OptionKey[] =>
  MODES[mode].options.filter((k) => !(k in (MODES[mode].forced ?? {})) && (OPTIONS[k].when?.(o, players) ?? true));
