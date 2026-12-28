import type { OptionMeta } from '../../engine/option-types';
import type { Paper } from '../../engine/modes';
import { packs } from '../common-options';
import { OWN_PACK, type GameCard, type Variant } from '../types';

export type QuizMode = 'classico' | 'passa' | 'duelo' | 'tudo' | 'relampago' | 'sobrevivencia' | 'equipes';

export interface SabendoOptions {
  mode: QuizMode;
  packs: string[];
  /** Na sobrevivência, é onde a dificuldade começa. */
  difficulty: 'misturado' | 'facil' | 'medio' | 'dificil' | 'especialista';
  rounds: number;
  /** Segundos por pergunta; 0 = sem tempo. */
  time: number;
  points: number;
  penalty: number;
  speed: boolean;
  /** Pergunta mais difícil vale mais. */
  mult: boolean;
  tiebreak: boolean;
  confirm: boolean;
  reveal: boolean;
  explain: boolean;
  shuffleOrder: boolean;
  /** Passa a Vez. */
  passes: number;
  passCost: number;
  passBonus: number;
  /** Duelo. `series` 0 = quantidade em `best`. */
  series: number;
  best: number;
  cup: 'mata' | 'todos' | 'fila';
  pairing: 'sorteio' | 'manual';
  /** Tudo ou Nada. `maxBet` 0 = sem limite. */
  start: number;
  minBet: number;
  maxBet: number;
  allIn: boolean;
  finale: boolean;
  broke: 'sai' | 'resgate';
  /** Relâmpago. */
  run: number;
  wrong: 'nada' | 'pontos' | 'tempo';
  skip: boolean;
  /** Sobrevivência. */
  lives: number;
  rise: boolean;
  heal: boolean;
  /** Equipes. */
  teams: number;
  forming: 'sorteio' | 'equilibrada' | 'manual';
  talk: number;
  steal: boolean;
  /** Quantas vezes cada ajuda pode ser usada na partida, por pessoa ou por time. */
  helpHalf: number;
  helpFriend: number;
  helpSwap: number;
  helpDouble: number;
  helpTime: number;
  helpCat: number;
  helpLife: number;
}

export const PACKS = [
  { id: 'gerais', name: 'Conhecimentos gerais' }, { id: 'futebol', name: 'Futebol' }, { id: 'esportes', name: 'Esportes' }, { id: 'automoveis', name: 'Automóveis' },
  { id: 'marcas', name: 'Marcas' }, { id: 'geografia', name: 'Geografia' }, { id: 'historia', name: 'História' }, { id: 'brasil', name: 'Brasil' },
  { id: 'riogrande', name: 'Rio Grande do Sul' }, { id: 'ciencias', name: 'Ciências' }, { id: 'biologia', name: 'Biologia' }, { id: 'tecnologia', name: 'Tecnologia' },
  { id: 'filmes', name: 'Filmes' }, { id: 'series', name: 'Séries' }, { id: 'musica', name: 'Música' }, { id: 'artistas', name: 'Artistas' },
  { id: 'celebridades', name: 'Celebridades' }, { id: 'jogos', name: 'Jogos' }, { id: 'pop', name: 'Cultura pop' }, { id: 'internet', name: 'Internet' },
  { id: 'animais', name: 'Animais' }, { id: 'gastronomia', name: 'Gastronomia' }, { id: 'curiosidades', name: 'Curiosidades' }, { id: 'engracadas', name: 'Perguntas engraçadas' },
];

type Meta = OptionMeta<SabendoOptions>;
const uses = (label: string, help: string, when?: Meta['when']): Meta => ({ group: 'ajudas', label, help, control: { type: 'stepper', min: 0, max: 5, zero: 'Desligada.' }, ...(when ? { when } : {}) });
const timed = (o: SabendoOptions) => o.time > 0;

/** Duelos até o fim, para avisar antes de começar. */
export function fightsFor(o: Pick<SabendoOptions, 'cup'>, n: number): number {
  return o.cup === 'todos' ? (n * (n - 1)) / 2 : n - 1;
}
export const seriesOf = (o: Pick<SabendoOptions, 'series' | 'best'>) => (o.series === 0 ? o.best : o.series);
export const maxTeams = (n: number) => Math.max(2, Math.min(6, Math.floor(n / 2)));
export const teamsOf = (o: Pick<SabendoOptions, 'teams'>, n: number) => Math.min(o.teams, maxTeams(n));

const COMMON: (keyof SabendoOptions)[] = ['packs', 'difficulty'];
const SHOWN: (keyof SabendoOptions)[] = ['confirm', 'reveal', 'explain'];

const variants: Variant<SabendoOptions>[] = [
  {
    id: 'classico', name: 'Quiz Clássico', tagline: 'Uma pergunta para cada um. Quem sabe mais, leva.', paper: 'amarelo', min: 2, max: 24, minutes: [10, 25],
    steps: ['Na sua vez, leia a pergunta em voz alta e escolha uma das quatro respostas.', 'Acertou, pontua. A vez passa para a próxima pessoa.', 'Todos respondem a mesma quantidade, com a mesma dificuldade em cada rodada.'],
    win: 'Quem somar mais pontos no fim das rodadas.', score: 'Cada acerto vale os pontos combinados. Erro pode tirar, e responder rápido pode dar um extra.',
    keys: [...COMMON, 'rounds', 'time', 'points', 'penalty', 'speed', 'mult', 'tiebreak', 'shuffleOrder', ...SHOWN, 'helpHalf', 'helpFriend', 'helpSwap', 'helpDouble', 'helpTime', 'helpCat'],
    quick: ['packs', 'difficulty', 'rounds', 'time'],
    defaults: { helpHalf: 1, helpFriend: 1, helpSwap: 1 },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { rounds: 10, time: 20, penalty: 5, speed: true, mult: true, tiebreak: true, helpFriend: 0 } },
      { id: 'rapido', name: 'Rápido', patch: { rounds: 4, time: 15, explain: false, helpFriend: 0 } },
    ],
  },
  {
    id: 'passa', name: 'Passa a Vez', tagline: 'Não sabe? Empurra para o próximo.', paper: 'azul', min: 2, max: 24, minutes: [10, 20],
    steps: ['Responda, ou passe a mesma pergunta para a próxima pessoa.', 'Quem recebe também pode passar, até o limite. O último tem que se virar.', 'Acertar uma pergunta que veio passada vale mais.', 'Se ninguém souber, a resposta aparece e vem outra.'],
    win: 'Quem somar mais pontos quando acabarem as rodadas.', score: 'Acerto pontua, com extra se a pergunta veio passada. Erro e passagem podem custar pontos.',
    keys: [...COMMON, 'rounds', 'passes', 'time', 'points', 'penalty', 'passCost', 'passBonus', 'mult', 'tiebreak', 'shuffleOrder', ...SHOWN, 'helpHalf', 'helpFriend', 'helpDouble', 'helpTime'],
    quick: ['packs', 'difficulty', 'rounds', 'passes', 'time'],
    defaults: { rounds: 5, penalty: 5, passBonus: 5, difficulty: 'medio' },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { rounds: 6, time: 15, penalty: 10, passCost: 2, passBonus: 10, tiebreak: true } },
      { id: 'rapido', name: 'Rápido', patch: { rounds: 3, time: 15, passes: 2, explain: false } },
    ],
  },
  {
    id: 'duelo', name: 'Duelo', tagline: 'Frente a frente, até um cair.', paper: 'vermelho', min: 2, max: 24, minutes: [5, 30],
    steps: ['Dois se enfrentam. Em cada rodada, uma pergunta para cada um, da mesma categoria e do mesmo nível.', 'Vence o duelo quem acertar mais. Empatou, vêm perguntas extras até alguém errar sozinho.', 'Com mais gente, escolham entre mata-mata, todos contra todos ou quem ganha fica.'],
    win: 'Quem vencer o último duelo. Em todos contra todos, quem vencer mais duelos.', score: 'Conta o número de duelos vencidos.',
    keys: [...COMMON, 'series', 'best', 'cup', 'pairing', 'time', ...SHOWN, 'helpHalf', 'helpFriend', 'helpSwap', 'helpTime'],
    quick: ['packs', 'difficulty', 'series', 'best', 'cup', 'pairing'],
    defaults: { time: 20, explain: false },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { series: 5, time: 15, difficulty: 'dificil' } },
      { id: 'rapido', name: 'Rápido', patch: { series: 0, best: 1, time: 15 } },
    ],
  },
  {
    id: 'tudo', name: 'Tudo ou Nada', tagline: 'Quanto você aposta que sabe?', paper: 'verde', min: 2, max: 16, minutes: [10, 25],
    steps: ['Antes da pergunta, você vê só a categoria e a dificuldade.', 'Decida quantos pontos arriscar. Depois não dá para voltar atrás.', 'Acertou, ganha. Errou, perde o que arriscou.', 'Os pontos são só de brincadeira: valem dentro desta partida.'],
    win: 'Quem tiver mais pontos no fim, ou o último que não zerou.', score: 'Ganha ou perde o que arriscou. Pergunta difícil paga mais.',
    keys: [...COMMON, 'rounds', 'start', 'minBet', 'maxBet', 'allIn', 'mult', 'finale', 'broke', 'time', 'shuffleOrder', ...SHOWN, 'helpHalf', 'helpFriend', 'helpSwap', 'helpTime', 'helpCat'],
    quick: ['packs', 'difficulty', 'rounds', 'start', 'broke'],
    defaults: { rounds: 6, mult: true, finale: true },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { rounds: 8, broke: 'sai', minBet: 20, time: 20 } },
      { id: 'rapido', name: 'Rápido', patch: { rounds: 3, minBet: 20, time: 20, explain: false } },
    ],
  },
  {
    id: 'relampago', name: 'Relâmpago', tagline: 'O máximo de respostas antes do apito.', paper: 'laranja', min: 2, max: 24, minutes: [5, 20],
    steps: ['Cada um tem o mesmo tempo e responde o máximo que conseguir.', 'Um toque já responde, e a próxima pergunta entra na hora.', 'A dificuldade segue a mesma sequência para todos.'],
    win: 'Quem fizer mais pontos na própria vez.', score: 'Cada acerto pontua. Errar pode não custar nada, tirar pontos ou comer segundos.',
    keys: [...COMMON, 'run', 'wrong', 'skip', 'points', 'shuffleOrder', 'helpHalf', 'helpTime'],
    quick: ['packs', 'difficulty', 'run', 'wrong', 'skip'],
    defaults: { difficulty: 'facil', confirm: false },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { difficulty: 'misturado', wrong: 'tempo' } },
      { id: 'rapido', name: 'Rápido', patch: { run: 30 } },
    ],
  },
  {
    id: 'sobrevivencia', name: 'Sobrevivência', tagline: 'Errou, sangrou. Fica o último.', paper: 'rosa', min: 2, max: 24, minutes: [10, 30],
    steps: ['Todos começam com as mesmas vidas. Cada erro custa uma.', 'Sem vidas, você sai da roda e a vez nem passa mais por você.', 'A cada duas voltas as perguntas ficam mais difíceis.', 'Se os últimos caírem na mesma volta, eles voltam com uma vida para decidir.'],
    win: 'O último que ainda tiver vida.', score: 'A colocação segue a ordem de saída: quem dura mais fica na frente.',
    keys: ['packs', 'lives', 'difficulty', 'rise', 'heal', 'time', 'shuffleOrder', ...SHOWN, 'helpHalf', 'helpFriend', 'helpSwap', 'helpTime', 'helpCat', 'helpLife'],
    quick: ['packs', 'lives', 'difficulty', 'time'],
    defaults: { difficulty: 'facil', time: 20, helpHalf: 1, helpSwap: 1 },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { lives: 3, difficulty: 'medio', time: 15, helpHalf: 0, helpSwap: 0 } },
      { id: 'rapido', name: 'Rápido', patch: { lives: 1, time: 15, explain: false } },
    ],
  },
  {
    id: 'equipes', name: 'Quiz em Equipes', tagline: 'Discutam. Depois alguém leva a culpa.', paper: 'lilas', min: 4, max: 24, minutes: [15, 30],
    steps: ['Dividam os times e escolham nome e cor.', 'Cada time recebe uma pergunta por rodada. Conversem à vontade e confirmem uma resposta só.', 'Errou? O próximo time pode roubar a pergunta por metade dos pontos.', 'A última rodada vale em dobro.'],
    win: 'O time com mais pontos no fim das rodadas.', score: 'Acerto do time vale cheio; pergunta roubada, metade.',
    keys: ['teams', 'forming', ...COMMON, 'rounds', 'talk', 'time', 'points', 'penalty', 'steal', 'finale', 'mult', 'tiebreak', ...SHOWN, 'helpHalf', 'helpSwap', 'helpDouble', 'helpTime', 'helpCat'],
    quick: ['teams', 'forming', 'packs', 'difficulty', 'rounds', 'steal'],
    defaults: { rounds: 6, talk: 30, time: 20, finale: true, tiebreak: true, helpHalf: 1, helpSwap: 1, helpDouble: 1 },
    presets: [
      { id: 'casual', name: 'Casual', patch: {} },
      { id: 'competitivo', name: 'Competitivo', patch: { rounds: 8, talk: 15, time: 15, penalty: 5, mult: true } },
      { id: 'rapido', name: 'Rápido', patch: { rounds: 4, talk: 15, time: 15, explain: false } },
    ],
  },
];

export const card: GameCard<SabendoOptions> = {
  id: 'sabendo',
  name: 'Tá Sabendo?',
  tagline: 'Sete jeitos de provar que sabe. Ou que chuta bem.',
  paper: 'amarelo' satisfies Paper,
  min: 2,
  max: 24,
  minutes: [5, 30],
  steps: [
    'Escolham uma das sete modalidades: sozinho, em duelo, apostando ou em times.',
    'Leia a pergunta em voz alta e escolha uma das quatro respostas.',
    'Toque de novo para confirmar. Só então aparece quem acertou.',
  ],
  win: 'Depende da modalidade: mais pontos, mais duelos ou a última vida.',
  score: 'Cada modalidade tem os próprios pontos. No placar geral, o pódio vale 3, 2 e 1.',
  options: {
    mode: { group: 'especiais', label: 'Modalidade', control: { type: 'choice', choices: variants.map((v) => [v.id, v.name]) } },
    packs: packs(),
    difficulty: { group: 'conteudo', label: 'Dificuldade', control: { type: 'choice', choices: [['misturado', 'Misturada'], ['facil', 'Fácil'], ['medio', 'Média'], ['dificil', 'Difícil'], ['especialista', 'Especialista']] } },
    rounds: { group: 'tempo', label: 'Rodadas', help: 'Uma pergunta para cada um por rodada.', control: { type: 'stepper', min: 1, max: 20 } },
    time: { group: 'tempo', label: 'Tempo por pergunta', control: { type: 'duration', presets: [0, 15, 20, 30, 45], max: 120 } },
    points: { group: 'pontos', label: 'Acerto vale', control: { type: 'choice', choices: [[5, '5'], [10, '10'], [20, '20'], [50, '50']] } },
    penalty: { group: 'pontos', label: 'Erro tira', control: { type: 'choice', choices: [[0, 'Nada'], [5, '5'], [10, '10'], [20, '20']] } },
    speed: { group: 'pontos', label: 'Extra por rapidez', help: 'Até metade a mais para quem responde logo.', control: { type: 'toggle' }, when: timed },
    mult: { group: 'pontos', label: 'Difícil vale mais', help: 'Média 1,5 vez, difícil o dobro, especialista o triplo.', control: { type: 'toggle' } },
    tiebreak: { group: 'pontos', label: 'Desempatar no fim', help: 'Empate no topo ganha perguntas extras até sobrar um.', control: { type: 'toggle' } },
    confirm: { group: 'especiais', label: 'Confirmar a resposta', help: 'Pede um segundo toque, contra dedo nervoso.', control: { type: 'toggle' } },
    reveal: { group: 'especiais', label: 'Mostrar a resposta certa', control: { type: 'toggle' } },
    explain: { group: 'especiais', label: 'Contar o porquê', help: 'Uma linha de explicação depois da resposta.', control: { type: 'toggle' }, when: (o) => o.reveal },
    shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a vez segue a ordem da roda.', control: { type: 'toggle' } },
    passes: { group: 'especiais', label: 'Quantas vezes pode passar', control: { type: 'stepper', min: 1, max: (_, n) => Math.max(1, Math.min(10, n - 1)) } },
    passCost: { group: 'pontos', label: 'Passar custa', control: { type: 'choice', choices: [[0, 'Nada'], [2, '2'], [5, '5']] } },
    passBonus: { group: 'pontos', label: 'Extra por salvar a pergunta', help: 'Para quem acerta uma que veio passada.', control: { type: 'choice', choices: [[0, 'Nada'], [5, '5'], [10, '10']] } },
    series: { group: 'especiais', label: 'Tamanho do duelo', control: { type: 'choice', choices: [[3, 'Melhor de 3'], [5, 'Melhor de 5'], [7, 'Melhor de 7'], [0, 'Outro']] } },
    best: { group: 'especiais', label: 'Perguntas para cada um', control: { type: 'stepper', min: 1, max: 15 }, when: (o) => o.series === 0 },
    cup: { group: 'especiais', label: 'Com mais de duas pessoas', control: { type: 'choice', choices: [['mata', 'Mata-mata'], ['todos', 'Todos contra todos'], ['fila', 'Quem ganha fica']] }, when: (_, n) => n > 2 },
    pairing: { group: 'especiais', label: 'Quem enfrenta quem', control: { type: 'choice', choices: [['sorteio', 'Sorteado'], ['manual', 'A roda escolhe']] }, when: (_, n) => n > 2 },
    start: { group: 'pontos', label: 'Cada um começa com', control: { type: 'choice', choices: [[50, '50'], [100, '100'], [200, '200'], [500, '500']] } },
    minBet: { group: 'pontos', label: 'Aposta mínima', control: { type: 'choice', choices: [[5, '5'], [10, '10'], [20, '20'], [50, '50']] } },
    maxBet: { group: 'pontos', label: 'Aposta máxima', control: { type: 'choice', choices: [[0, 'Sem limite'], [50, '50'], [100, '100'], [200, '200']] } },
    allIn: { group: 'pontos', label: 'Pode arriscar tudo', help: 'Mesmo passando do máximo.', control: { type: 'toggle' }, when: (o) => o.maxBet > 0 },
    finale: { group: 'especiais', label: 'Rodada final', help: 'Em equipes, a última vale em dobro. Em Tudo ou Nada, é difícil e sem limite.', control: { type: 'toggle' } },
    broke: { group: 'eliminacao', label: 'Quem zerar', control: { type: 'choice', choices: [['resgate', 'Tenta voltar'], ['sai', 'Sai do jogo']] } },
    run: { group: 'tempo', label: 'Tempo de cada um', control: { type: 'duration', presets: [30, 60, 90, 120], max: 300 } },
    wrong: { group: 'pontos', label: 'Errou', control: { type: 'choice', choices: [['nada', 'Segue o jogo'], ['pontos', 'Perde metade de um acerto'], ['tempo', 'Perde 5 segundos']] } },
    skip: { group: 'especiais', label: 'Pode pular pergunta', control: { type: 'toggle' } },
    lives: { group: 'eliminacao', label: 'Vidas', control: { type: 'stepper', min: 1, max: 5 } },
    rise: { group: 'conteudo', label: 'Fica mais difícil', help: 'Sobe um nível a cada duas voltas.', control: { type: 'toggle' } },
    heal: { group: 'eliminacao', label: 'Recuperar vida', help: 'Três acertos seguidos devolvem uma.', control: { type: 'toggle' } },
    teams: { group: 'papeis', label: 'Times', control: { type: 'stepper', min: 2, max: (_, n) => maxTeams(n) } },
    forming: { group: 'papeis', label: 'Como dividir', control: { type: 'choice', choices: [['sorteio', 'Sorteados'], ['equilibrada', 'Alternando a roda'], ['manual', 'A roda escolhe']] } },
    talk: { group: 'tempo', label: 'Tempo para conversar', control: { type: 'duration', presets: [0, 15, 30, 60], max: 180 } },
    steal: { group: 'especiais', label: 'Roubar pergunta', help: 'Errou, o time seguinte tenta por metade dos pontos.', control: { type: 'toggle' } },
    helpHalf: uses('Tirar duas', 'Some com duas respostas erradas.'),
    helpFriend: uses('Perguntar a alguém', 'Uma pessoa da roda pode soprar.'),
    helpSwap: uses('Trocar a pergunta', 'Vem outra, do mesmo nível.'),
    helpDouble: uses('Valer o dobro', 'Escolha antes de responder.'),
    helpTime: uses('Mais tempo', 'Quinze segundos a mais.', (o) => o.mode === 'relampago' || o.time > 0),
    helpCat: uses('Escolher a categoria', 'Vale para a sua próxima pergunta.'),
    helpLife: uses('Recuperar uma vida', 'Só quando já perdeu alguma.', (o) => o.lives > 1),
  },
  quick: ['mode', 'packs', 'difficulty'],
  defaults: {
    mode: 'classico', packs: [...PACKS.map((p) => p.id), OWN_PACK], difficulty: 'misturado', rounds: 7, time: 30, points: 10, penalty: 0, speed: false, mult: false, tiebreak: false,
    confirm: true, reveal: true, explain: true, shuffleOrder: false, passes: 3, passCost: 0, passBonus: 0, series: 3, best: 1, cup: 'mata', pairing: 'sorteio',
    start: 100, minBet: 10, maxBet: 0, allIn: true, finale: false, broke: 'resgate', run: 60, wrong: 'nada', skip: true, lives: 3, rise: true, heal: false,
    teams: 2, forming: 'sorteio', talk: 0, steal: true, helpHalf: 0, helpFriend: 0, helpSwap: 0, helpDouble: 0, helpTime: 0, helpCat: 0, helpLife: 0,
  },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'pergunta', name: 'Perguntas', placeholder: '' }],
  variants,
  brief: (o, n) => {
    if (o.mode === 'equipes') {
      const t = teamsOf(o, n);
      const [low, high] = [Math.floor(n / t), Math.ceil(n / t)];
      return low === high ? `${t} times de ${low} pessoas.` : `${t} times, com ${low} ou ${high} pessoas.`;
    }
    if (o.mode === 'duelo') return n === 2 ? 'Um duelo só, valendo tudo.' : `${fightsFor(o, n)} duelos até sair quem vence.`;
    if (o.mode === 'relampago') return `Cerca de ${Math.max(1, Math.round((n * (o.run + 15)) / 60))} minutos, contando as trocas de vez.`;
    if (o.mode === 'sobrevivencia') return `${n} entram, ${o.lives === 1 ? 'com uma vida cada' : `com ${o.lives} vidas cada`}. Sai um vencedor.`;
    return `${o.rounds * n} perguntas, ${o.rounds} para cada um.`;
  },
};
