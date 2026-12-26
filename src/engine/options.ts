import { maxImpostors, recommendedImpostors } from './draw';
import { BASE_MODES, CHAOS_BASES, MODES } from './modes';
import { mixedCounts } from './modes/misturadas';
import { impostorCount } from './modes/shared';
import { MODIFIERS } from './modifiers';
import type { OptionMeta, Preset } from './option-types';
import type { AnswerKind, MatchOptions, ModeId, ModifierId, OptionKey } from './types';

export const QUESTION_KINDS: AnswerKind[] = ['numero', 'nota', 'jogador', 'texto'];
export const GENRES = ['Praia', 'Festas', 'Mistério', 'Viagens', 'Situações absurdas', 'Aventura', 'Cotidiano', 'Comédia'];

export const DEFAULT_OPTIONS: MatchOptions = {
  impostors: 0,
  randomCount: false,
  secretCount: false,
  infiltrators: 1,
  bluffers: 1,
  clueLevel: 'media',
  clueSpread: 'igual',
  tellCategory: false,
  pairDistance: 'par',
  difficulty: 'misturado',
  laps: 1,
  cluesPerTurn: 1,
  timer: 120,
  turnTimer: 0,
  strokeLimit: 0,
  voting: 'contagem',
  selfVote: false,
  tie: 'revotar',
  format: 'unica',
  finalGuess: false,
  guessTries: 1,
  revealRoles: true,
  impostorsKnow: false,
  awareImpostor: false,
  shuffleOrder: false,
  impostorStarts: true,
  guided: false,
  balanced: true,
  avoidRepeats: true,
  scoring: true,
  answerMode: 'individual',
  questionKinds: QUESTION_KINDS,
  hideQuestion: false,
  placeRoles: false,
  askOrder: 'sorteada',
  accusations: false,
  mimicVariant: 'sem',
  soundAllowed: false,
  drawClue: false,
  inkColors: false,
  genres: GENRES,
  scenarios: ['nenhum', 'um', 'dois', 'varios', 'todos'],
  multiAccuse: false,
  factionSplit: 'equilibrado',
  chaosIntensity: 'moderada',
  chaosBases: ['classico', 'pista', 'invisivel', 'local', 'mimica'],
  chaosMods: Object.keys(MODIFIERS) as ModifierId[],
  rouletteModes: ['classico', 'pista', 'invisivel', 'pergunta', 'local', 'sabedemais', 'mimica', 'desenho', 'misterioso'],
};

/** Escolhas guardadas em cada modo. Mudar em um não mexe nos outros. */
export type PerMode = Partial<Record<ModeId, Partial<MatchOptions>>>;

export function resolveOptions(mode: ModeId, saved: Partial<MatchOptions> | undefined): MatchOptions {
  const card = MODES[mode];
  return { ...DEFAULT_OPTIONS, ...card.defaults, ...saved, ...card.forced };
}

type Meta = OptionMeta<MatchOptions>;
const many = (o: MatchOptions, n: number) => impostorCount(n, o) > 1;

export const OPTIONS: Record<OptionKey, Meta> = {
  // Papéis
  impostors: { group: 'papeis', label: 'Impostores', control: { type: 'stepper', min: 1, max: (_, n) => maxImpostors(n), auto: recommendedImpostors }, shown: (o, n) => impostorCount(n, o) },
  randomCount: { group: 'papeis', label: 'Quantidade sorteada', help: 'O app sorteia de 1 até o número escolhido em Impostores.', control: { type: 'toggle' }, when: many },
  secretCount: { group: 'papeis', label: 'Quantidade secreta', help: 'A roda só descobre quantos eram no fim.', control: { type: 'toggle' }, when: many },
  infiltrators: { group: 'papeis', label: 'Infiltrados', help: 'Recebem uma palavra parecida, sem saber.', control: { type: 'stepper', min: (o, n) => (mixedCounts(n, o).bluffers ? 0 : 1), max: (o, n) => maxImpostors(n) - mixedCounts(n, o).bluffers }, shown: (o, n) => mixedCounts(n, o).infiltrators },
  bluffers: { group: 'papeis', label: 'Blefadores', help: 'Ficam sem palavra, e sabem disso.', control: { type: 'stepper', min: (o, n) => (mixedCounts(n, o).infiltrators ? 0 : 1), max: (o, n) => maxImpostors(n) - mixedCounts(n, o).infiltrators }, shown: (o, n) => mixedCounts(n, o).bluffers },
  impostorsKnow: { group: 'papeis', label: 'Impostores se conhecem', control: { type: 'toggle' }, when: (o, n) => many(o, n) && o.mimicVariant !== 'diferente' },
  awareImpostor: { group: 'papeis', label: 'Impostor sabe que é', help: 'Ele é avisado de que recebeu algo diferente do grupo.', control: { type: 'toggle' } },
  mimicVariant: { group: 'papeis', label: 'O impostor recebe', control: { type: 'choice', choices: [['sem', 'Nada'], ['pista', 'Uma pista'], ['diferente', 'Outra ação']] } },
  scenarios: { group: 'papeis', label: 'O que pode acontecer', control: { type: 'multi', choices: [['nenhum', 'Nenhum impostor'], ['um', 'Um'], ['dois', 'Dois'], ['varios', 'Três ou mais'], ['todos', 'Todo mundo']] } },
  factionSplit: { group: 'papeis', label: 'Divisão', control: { type: 'choice', choices: [['equilibrado', 'Meio a meio'], ['assimetrico', 'Desigual']] }, when: (_, n) => n >= 6 },
  placeRoles: { group: 'papeis', label: 'Função para cada um', help: 'Além do lugar, cada jogador recebe um papel típico dali.', control: { type: 'toggle' } },

  // Dificuldade e conteúdo
  difficulty: { group: 'conteudo', label: 'Dificuldade', control: { type: 'choice', choices: [['misturado', 'Misturada'], ['facil', 'Fácil'], ['medio', 'Média'], ['dificil', 'Difícil']] } },
  clueLevel: { group: 'conteudo', label: 'Pista do impostor', control: { type: 'choice', choices: [['nenhuma', 'Nenhuma'], ['vaga', 'Vaga'], ['media', 'Média'], ['categoria', 'Categoria'], ['especifica', 'Específica']] } },
  clueSpread: { group: 'conteudo', label: 'Com vários impostores', control: { type: 'choice', choices: [['igual', 'Mesma pista'], ['diferente', 'Uma para cada']] }, when: (o, n) => many(o, n) && o.clueLevel !== 'nenhuma' && o.clueLevel !== 'categoria' },
  tellCategory: { group: 'conteudo', label: 'Contar a categoria', help: 'O impostor fica sabendo se é bicho, comida, lugar…', control: { type: 'toggle' }, when: (o) => o.clueLevel !== 'categoria' },
  pairDistance: { group: 'conteudo', label: 'As duas palavras são', help: 'Quanto mais parecidas, mais difícil perceber quem está do outro lado.', control: { type: 'choice', choices: [['par', 'Quase iguais'], ['tema', 'Do mesmo assunto'], ['contraste', 'Bem diferentes']] } },
  drawClue: { group: 'conteudo', label: 'Pista para o impostor', control: { type: 'toggle' } },
  questionKinds: { group: 'conteudo', label: 'Tipos de pergunta', control: { type: 'multi', choices: [['numero', 'Número'], ['nota', 'Nota de 0 a 10'], ['jogador', 'Alguém da roda'], ['texto', 'Resposta aberta']] } },
  genres: { group: 'conteudo', label: 'Histórias de', control: { type: 'multi', choices: GENRES.map((g) => [g, g]) } },

  // Vezes e cronômetro
  timer: { group: 'tempo', label: 'Tempo de discussão', control: { type: 'duration', presets: [0, 30, 60, 120, 180, 300], max: 1800 } },
  laps: { group: 'tempo', label: 'Voltas', help: 'Quantas vezes cada um fala antes da discussão.', control: { type: 'stepper', min: 1, max: 5 } },
  cluesPerTurn: { group: 'tempo', label: 'Dicas por vez', control: { type: 'stepper', min: 1, max: 3 } },
  guided: { group: 'tempo', label: 'App passa a vez', help: 'Mostra de quem é a vez, um por um.', control: { type: 'toggle' } },
  turnTimer: { group: 'tempo', label: 'Tempo por vez', control: { type: 'duration', presets: [0, 5, 10, 15, 20, 30, 60], max: 300 }, when: (o) => o.guided },
  strokeLimit: { group: 'tempo', label: 'Traços por vez', control: { type: 'choice', choices: [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [0, 'Livre']] } },
  shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } },
  impostorStarts: { group: 'tempo', label: 'Impostor pode começar', help: 'Desligado, a primeira dica é sempre de um inocente.', control: { type: 'toggle' } },
  askOrder: { group: 'tempo', label: 'Quem pergunta', help: 'Livre: quem respondeu escolhe a próxima pessoa.', control: { type: 'choice', choices: [['sorteada', 'O app sorteia'], ['livre', 'Livre']] } },

  // Votação
  voting: { group: 'votacao', label: 'Votação', help: 'No app: digam os votos e o app soma. Secreta: o celular passa e cada um vota escondido. Só marcar: a roda decide e marca os nomes.', control: { type: 'choice', choices: [['contagem', 'No app'], ['digital', 'Secreta'], ['verbal', 'Só marcar']] } },
  selfVote: { group: 'votacao', label: 'Votar em si mesmo', control: { type: 'toggle' }, when: (o) => o.voting !== 'verbal' },
  tie: { group: 'votacao', label: 'Se der empate', control: { type: 'choice', choices: [['revotar', 'Nova votação'], ['discutir', 'Mais discussão'], ['ninguem', 'Ninguém sai']] } },
  multiAccuse: { group: 'votacao', label: 'Acusar vários', help: 'O grupo pode acusar mais de um, mas só vence com a lista exata.', control: { type: 'toggle' } },

  // Eliminação
  format: { group: 'eliminacao', label: 'Quem sai', help: 'De uma vez: uma votação só, e saem os mais votados, um para cada impostor. Um por rodada: sai um, e a roda continua.', control: { type: 'choice', choices: [['unica', 'De uma vez'], ['eliminacao', 'Um por rodada']] } },
  revealRoles: { group: 'eliminacao', label: 'Mostrar papel de quem sai', help: 'Desligado, os papéis só aparecem no fim.', control: { type: 'toggle' }, when: (o) => o.format === 'eliminacao' },

  // Regras especiais
  finalGuess: { group: 'especiais', label: 'Palpite final', help: 'Se a roda pegar todos, os impostores ainda vencem se adivinharem o segredo.', control: { type: 'toggle' } },
  guessTries: { group: 'especiais', label: 'Tentativas de palpite', control: { type: 'stepper', min: 1, max: 3 }, when: (o) => o.finalGuess },
  accusations: { group: 'especiais', label: 'Acusar a qualquer hora', help: 'Cada um pode parar o jogo e acusar uma vez por rodada. A roda diz se concorda.', control: { type: 'toggle' } },
  answerMode: { group: 'especiais', label: 'Respostas', help: 'No celular: cada um digita a sua. Em voz alta: uma pessoa anota as de todos.', control: { type: 'choice', choices: [['individual', 'No celular'], ['responsavel', 'Em voz alta']] } },
  hideQuestion: { group: 'especiais', label: 'Esconder a pergunta', help: 'A roda vê só as respostas. A pergunta da maioria aparece no fim.', control: { type: 'toggle' } },
  soundAllowed: { group: 'especiais', label: 'Barulho vale', help: 'Som de boca e de objeto pode. Palavra, não.', control: { type: 'toggle' } },
  inkColors: { group: 'especiais', label: 'Uma cor para cada um', help: 'Dá para ver quem fez cada traço enquanto o desenho acontece.', control: { type: 'toggle' } },
  chaosIntensity: { group: 'especiais', label: 'Intensidade', control: { type: 'choice', choices: [['leve', 'Leve'], ['moderada', 'Moderada'], ['caotica', 'Caótica']] } },
  chaosBases: { group: 'especiais', label: 'Modos que podem sair', control: { type: 'multi', choices: CHAOS_BASES.map((id) => [id, BASE_MODES[id].name]) } },
  chaosMods: { group: 'especiais', label: 'Regras malucas que podem sair', control: { type: 'multi', choices: Object.values(MODIFIERS).map((m) => [m.id, m.name]) } },
  rouletteModes: { group: 'especiais', label: 'Modos na roleta', control: { type: 'multi', choices: [...Object.values(BASE_MODES).map((m): [string, string] => [m.id, m.name]), ['caos', 'Caos']] } },

  // Sorteio e pontos
  balanced: { group: 'pontos', label: 'Sorteio equilibrado', help: 'Quem está há tempo sem papel especial tem um pouco mais de chance. Desligado, cada partida é independente.', control: { type: 'toggle' } },
  avoidRepeats: { group: 'pontos', label: 'Evitar repetição', help: 'O que já saiu neste aparelho só volta depois do resto.', control: { type: 'toggle' } },
  scoring: { group: 'pontos', label: 'Contar pontos', control: { type: 'toggle' } },
};

/** Configurações visíveis agora, dado o modo, as escolhas e o tamanho do grupo. */
export const visibleOptions = (mode: ModeId, o: MatchOptions, players: number): OptionKey[] =>
  MODES[mode].options.filter((k) => !(k in (MODES[mode].forced ?? {})) && (OPTIONS[k].when?.(o, players) ?? true));

const PRESETS: Preset<MatchOptions>[] = [
  { id: 'casual', name: 'Casual', patch: {} },
  { id: 'rapido', name: 'Rápido', patch: { timer: 60, laps: 1, guided: false, difficulty: 'facil', format: 'unica', voting: 'contagem', tie: 'ninguem' } },
  { id: 'competitivo', name: 'Competitivo', patch: { format: 'eliminacao', voting: 'digital', guided: true, turnTimer: 30, timer: 180, difficulty: 'dificil', finalGuess: true, impostorStarts: false, revealRoles: false } },
  { id: 'caos', name: 'Caos total', patch: { randomCount: true, secretCount: true, shuffleOrder: true, guided: true, turnTimer: 5, laps: 2, timer: 60, accusations: true, selfVote: true, tie: 'ninguem', revealRoles: false, format: 'eliminacao' } },
];

/** Conjuntos prontos para um modo, só com o que ele de fato oferece. */
export function presetsFor(mode: ModeId): Preset<MatchOptions>[] {
  const { options, forced = {} } = MODES[mode];
  const list = PRESETS.map((p) => ({ ...p, patch: Object.fromEntries(Object.entries(p.patch).filter(([k]) => options.includes(k as OptionKey) && !(k in forced))) as Partial<MatchOptions> }));
  return Object.keys(list[2]!.patch).length < 3 ? [] : list;
}
