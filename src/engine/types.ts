export type Id = string;

export interface Player {
  id: Id;
  name: string;
  avatar: number;
}

export type ModeId =
  | 'classico' | 'pista' | 'invisivel' | 'misturadas'
  | 'pergunta' | 'local' | 'sabedemais'
  | 'mimica' | 'desenho' | 'historia'
  | 'misterioso' | 'faccoes' | 'caos' | 'roleta';

/** Modos que de fato distribuem papéis. Caos e Roleta escolhem um destes. */
export type BaseModeId = Exclude<ModeId, 'caos' | 'roleta'>;

export type RoleId = 'comum' | 'impostor' | 'infiltrado' | 'blefador' | 'sabichao' | 'faccaoA' | 'faccaoB';

export type Difficulty = 'facil' | 'medio' | 'dificil';
export type ClueLevel = 'nenhuma' | 'vaga' | 'media' | 'categoria' | 'especifica';

export type ModifierId =
  | 'palavraUnica' | 'tresSegundos' | 'semRepeticao' | 'mimicaRelampago' | 'emoji'
  | 'interrogatorio' | 'ordemMaluca' | 'dicaProibida' | 'acusacaoFinal';

export interface MatchOptions {
  /** 0 = usar a quantidade recomendada para o tamanho do grupo. */
  impostors: number;
  /** Sorteia em segredo entre 1 e `impostors`. */
  secretCount: boolean;
  infiltrators: number;
  bluffers: number;
  clueLevel: ClueLevel;
  difficulty: Difficulty | 'misturado';
  laps: number;
  /** Segundos de discussão; 0 desliga. */
  timer: number;
  /** Segundos por vez; 0 desliga. */
  turnTimer: number;
  /** Traços por vez no desenho; 0 = livre. */
  strokeLimit: number;
  voting: 'verbal' | 'digital';
  selfVote: boolean;
  tie: 'revotar' | 'discutir' | 'ninguem';
  format: 'eliminacao' | 'unica';
  finalGuess: boolean;
  revealRoles: boolean;
  impostorsKnow: boolean;
  awareImpostor: boolean;
  shuffleOrder: boolean;
  /** O app passa a vez de cada jogador na tela. */
  guided: boolean;
  balanced: boolean;
  scoring: boolean;
  answerMode: 'individual' | 'responsavel';
  placeRoles: boolean;
  mimicVariant: 'sem' | 'pista' | 'diferente';
  drawClue: boolean;
  scenarios: Scenario[];
  multiAccuse: boolean;
  factionSplit: 'equilibrado' | 'assimetrico';
  chaosIntensity: 'leve' | 'moderada' | 'caotica';
  chaosBases: BaseModeId[];
  rouletteModes: Exclude<ModeId, 'roleta'>[];
}

export type OptionKey = keyof MatchOptions;
export type Scenario = 'nenhum' | 'um' | 'dois' | 'varios' | 'todos';

/** O que aparece dentro do folheto quando o jogador segura para ver. */
export interface Secret {
  /** "Você é o impostor", em letra gigante. Só para quem sabe o próprio papel. */
  role?: string;
  kicker: string;
  main: string;
  note: string;
}

export interface Seat {
  player: Player;
  role: RoleId;
  /** Conteúdo recebido (palavra, pergunta, premissa…). Vazio para quem não recebeu nada. */
  item: string;
  secret: Secret;
  alive: boolean;
}

export interface MatchContent {
  /** Identificador para o histórico de repetição. */
  id: string;
  kind: ContentKind;
  /** Rótulo público de "a verdade" na tela de resultado. */
  label: string;
  truth: string;
  alt: string;
  category: string;
  categoryId: string;
  answerKind?: AnswerKind;
  forbidden?: string;
}

export type ContentKind = 'palavras' | 'perguntas' | 'locais' | 'mimicas' | 'desenhos' | 'historias' | 'temas';
export type AnswerKind = 'numero' | 'texto' | 'jogador' | 'nota';

export type Stage =
  | 'regras' | 'revelacao' | 'registro' | 'mural' | 'turnos' | 'desenho'
  | 'interrogatorio' | 'discussao' | 'votacao' | 'apuracao' | 'chance' | 'resultado';

/** Relógio baseado em horário real: segue certo mesmo com o app em segundo plano. */
export interface Clock {
  total: number;
  /** Horário (ms) em que termina, quando rodando. */
  endsAt: number | null;
  /** Milissegundos restantes, quando parado. */
  left: number;
}

export interface Stroke {
  by: Id;
  /** Coordenadas intercaladas x,y de 0 a 1000. */
  pts: number[];
}

export const NOBODY = '#nenhum';
export const EVERYBODY = '#todos';

export interface Vote {
  voters: Id[];
  candidates: Id[];
  /** Opções extras do Misterioso (`#nenhum`, `#todos`). */
  declarations: string[];
  ballots: Record<Id, string[]>;
  revote: number;
}

export interface Tally {
  counts: Record<string, number>;
  top: string[];
  /** Alvos definidos pelo grupo; vazio = sem decisão. */
  decided: string[];
  tie: boolean;
}

export interface RoundLog {
  number: number;
  tally: Tally | null;
  ballots: Record<Id, string[]>;
  out: Id | null;
  outRole: RoleId | null;
}

export type Winner = 'grupo' | 'impostores' | 'individual' | 'ninguem';

export interface Outcome {
  winner: Winner;
  title: string;
  reason: string;
  winners: Id[];
  points: Record<Id, number>;
  highlights: string[];
}

export interface Match {
  id: string;
  /** Número da partida na sessão. */
  number: number;
  modeId: ModeId;
  base: BaseModeId;
  viaRoulette: boolean;
  options: MatchOptions;
  modifiers: ModifierId[];
  seats: Seat[];
  content: MatchContent;
  scenario?: Scenario;
  stage: Stage;
  revealIndex: number;
  round: number;
  lap: number;
  order: Id[];
  turn: number;
  /** Quem responde a quem em cada vez, no Local Secreto. */
  targets: Id[];
  answers: Record<Id, string>;
  /** Uma linha por volta; dentro dela, emojis separados por espaço. */
  emojis: Record<Id, string>;
  strokes: Stroke[];
  /** Quantos traços existiam quando a vez atual começou: o que vem depois é de quem está na vez. */
  turnFrom: number;
  accusers: Id[];
  suspect: Id | null;
  clock: Clock | null;
  vote: Vote | null;
  log: RoundLog[];
  guess: { by: Id; text: string; right: boolean | null } | null;
  outcome: Outcome | null;
}
