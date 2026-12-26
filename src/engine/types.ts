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
  /** Sorteia a quantidade entre 1 e `impostors`. */
  randomCount: boolean;
  /** Não conta à roda quantos são. */
  secretCount: boolean;
  infiltrators: number;
  bluffers: number;
  clueLevel: ClueLevel;
  /** Com vários impostores: a mesma pista para todos ou uma para cada. */
  clueSpread: 'igual' | 'diferente';
  /** Conta ao impostor de que categoria é a palavra. */
  tellCategory: boolean;
  /** Distância entre as duas palavras: o par escolhido a dedo, o mesmo tema ou só a mesma categoria. */
  pairDistance: 'par' | 'tema' | 'contraste';
  difficulty: Difficulty | 'misturado';
  laps: number;
  /** Dicas que cada um dá na sua vez. */
  cluesPerTurn: number;
  /** Segundos de discussão; 0 desliga. */
  timer: number;
  /** Segundos por vez; 0 desliga. */
  turnTimer: number;
  /** Traços por vez no desenho; 0 = livre. */
  strokeLimit: number;
  /** Votos somados na tela, celular passando em segredo ou só o nome de quem a roda acusou. */
  voting: 'contagem' | 'digital' | 'verbal';
  selfVote: boolean;
  tie: 'revotar' | 'discutir' | 'ninguem';
  /** `unica`: uma votação, saem tantos quantos forem os impostores. `eliminacao`: sai um por rodada. */
  format: 'eliminacao' | 'unica';
  finalGuess: boolean;
  /** Quantos palpites cabem na última chance. */
  guessTries: number;
  revealRoles: boolean;
  impostorsKnow: boolean;
  awareImpostor: boolean;
  shuffleOrder: boolean;
  /** Desligado, quem começa a rodada é sempre inocente. */
  impostorStarts: boolean;
  /** O app passa a vez de cada jogador na tela. */
  guided: boolean;
  balanced: boolean;
  avoidRepeats: boolean;
  scoring: boolean;
  answerMode: 'individual' | 'responsavel';
  /** Formatos de pergunta que podem sair. */
  questionKinds: AnswerKind[];
  /** Só mostra as respostas; a pergunta da maioria fica para o fim. */
  hideQuestion: boolean;
  placeRoles: boolean;
  /** Quem pergunta a quem: sorteado pelo app ou quem respondeu escolhe o próximo. */
  askOrder: 'sorteada' | 'livre';
  /** Permite acusar alguém na hora, antes da votação. */
  accusations: boolean;
  mimicVariant: 'sem' | 'pista' | 'diferente';
  soundAllowed: boolean;
  drawClue: boolean;
  /** Uma cor de tinta para cada pessoa. */
  inkColors: boolean;
  genres: string[];
  scenarios: Scenario[];
  multiAccuse: boolean;
  factionSplit: 'equilibrado' | 'assimetrico';
  chaosIntensity: 'leve' | 'moderada' | 'caotica';
  chaosBases: BaseModeId[];
  chaosMods: ModifierId[];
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
  /** Votos ditos em voz alta e somados na tela. */
  counts: Record<string, number>;
  revote: number;
  /** Quantas pessoas saem nesta votação. */
  slots: number;
  /** Quantos nomes cada um pode marcar. */
  limit: number;
  /** Já garantidos para sair, à espera do desempate dos outros. */
  kept: Id[];
}

export interface Tally {
  counts: Record<string, number>;
  /** Alvos definidos pelo grupo; vazio = sem decisão. */
  decided: string[];
  /** Quem empatou na disputa das últimas vagas. */
  tied: string[];
  tie: boolean;
}

export interface RoundLog {
  number: number;
  tally: Tally | null;
  ballots: Record<Id, string[]>;
  /** Quem saiu da roda nesta votação. */
  outs: Id[];
  /** Acusação direta, fora da votação normal. */
  direct?: boolean;
}

/** Pergunta e respostas de uma rodada que já passou. */
export interface PastRound {
  number: number;
  contentId: string;
  truth: string;
  alt: string;
  answers: Record<Id, string>;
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
  /** Rodadas anteriores, nos modos que trocam a pergunta a cada uma. */
  past?: PastRound[];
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
  /** `missed`: palpites que já erraram, quando há mais de uma tentativa. */
  guess: { by: Id; text: string; right: boolean | null; missed?: string[] } | null;
  outcome: Outcome | null;
}
