import type { GameCard } from '../types';
import { cast, castText, MAX_INFILTRATORS, recommended } from './roles';

export interface CidadeOptions {
  /** Quais papéis especiais entram. */
  mode: 'simples' | 'completo' | 'manual';
  /** 0 = o recomendado para o tamanho da roda. */
  infiltrators: number;
  detectives: number;
  doctors: number;
  gossips: number;
  guardian: boolean;
  jester: boolean;
  /** Infiltrados sabem quem são os parceiros. */
  know: boolean;
  /** app: o celular passa de mão em mão. pessoa: alguém da roda conduz e não joga. */
  narrator: 'app' | 'pessoa';
  /** Primeira noite sem ataque. */
  calmFirst: boolean;
  selfHeal: boolean;
  /** Segundos de cada um à noite; 0 = sem pressa. */
  nightTime: number;
  discussion: number;
  voting: 'contagem' | 'digital' | 'verbal';
  /** Dá para votar em ninguém. */
  abstain: boolean;
  tie: 'revota' | 'ninguem' | 'sorteio';
  /** Mostra o papel de quem sai. */
  reveal: boolean;
  jesterWin: 'segue' | 'acaba';
}

/** Quem de fato joga: com narrador humano, um a menos. */
export const seats = (o: Pick<CidadeOptions, 'narrator'>, people: number) => people - (o.narrator === 'pessoa' ? 1 : 0);

const manual = (o: CidadeOptions) => o.mode === 'manual';

export const card: GameCard<CidadeOptions> = {
  id: 'cidade',
  name: 'Cidade Dorme',
  tagline: 'De dia, todo mundo é santo.',
  paper: 'azul',
  min: 5,
  max: 24,
  minutes: [15, 45],
  steps: [
    'Cada um vê o próprio papel em segredo. Entre os moradores há infiltrados.',
    'De noite o celular passa por todos, e cada um escolhe alguém. Quem não tem poder registra só um palpite, para ninguém saber quem é quem.',
    'De manhã o app conta quem não acordou.',
    'De dia a roda conversa e vota em quem deve deixar a cidade.',
    'Quem sai não fala mais do jogo. A noite cai de novo até um lado vencer.',
  ],
  win: 'A cidade vence ao tirar todos os infiltrados. Eles vencem quando empatam em número com o resto. O bobo da corte vence se a roda votar nele.',
  score: 'Vence o lado inteiro, com quem saiu no caminho.',
  options: {
    mode: { group: 'papeis', label: 'Papéis especiais', help: 'Simples: detetive e médico. Completo: entram fofoqueiro, bobo e guardião conforme a roda cresce.', control: { type: 'choice', choices: [['simples', 'Simples'], ['completo', 'Completo'], ['manual', 'Eu escolho']] } },
    infiltrators: { group: 'papeis', label: 'Infiltrados', control: { type: 'stepper', min: 1, max: (o, n) => MAX_INFILTRATORS(seats(o as CidadeOptions, n)), auto: (n, o) => recommended(seats(o as CidadeOptions, n)) }, shown: (o, n) => cast(seats(o, n), o).infiltrado },
    detectives: { group: 'papeis', label: 'Detetives', control: { type: 'stepper', min: 0, max: 2 }, when: manual },
    doctors: { group: 'papeis', label: 'Médicos', control: { type: 'stepper', min: 0, max: 2 }, when: manual },
    gossips: { group: 'papeis', label: 'Fofoqueiros', control: { type: 'stepper', min: 0, max: 2 }, when: manual },
    guardian: { group: 'papeis', label: 'Guardião', control: { type: 'toggle' }, when: manual },
    jester: { group: 'papeis', label: 'Bobo da corte', control: { type: 'toggle' }, when: manual },
    know: { group: 'papeis', label: 'Infiltrados se conhecem', help: 'Desligado, cada um ataca por conta própria. Vale o alvo mais escolhido.', control: { type: 'toggle' }, when: (o, n) => cast(seats(o, n), o).infiltrado > 1 && o.narrator === 'app' },
    narrator: { group: 'especiais', label: 'Quem conduz a noite', help: 'Com narrador, uma pessoa fica fora do jogo, chama os papéis e segura o celular.', control: { type: 'choice', choices: [['app', 'O celular passa'], ['pessoa', 'Um narrador']] } },
    calmFirst: { group: 'especiais', label: 'Primeira noite calma', help: 'Ninguém é atacado na primeira noite. Detetive e fofoqueiro já trabalham.', control: { type: 'toggle' } },
    selfHeal: { group: 'especiais', label: 'Médico pode cuidar de si', control: { type: 'toggle' }, when: (o, n) => cast(seats(o, n), o).medico > 0 },
    jesterWin: { group: 'especiais', label: 'Se votarem no bobo', control: { type: 'choice', choices: [['segue', 'Ele vence e o jogo segue'], ['acaba', 'Ele vence e acaba']] }, when: (o, n) => cast(seats(o, n), o).bobo > 0 },
    nightTime: { group: 'tempo', label: 'Tempo de cada um à noite', help: 'Igual para todos os papéis.', control: { type: 'duration', presets: [0, 15, 20, 30], max: 120 } },
    discussion: { group: 'tempo', label: 'Conversa do dia', control: { type: 'duration', presets: [0, 90, 180, 300], max: 900 } },
    voting: { group: 'votacao', label: 'Votação', control: { type: 'choice', choices: [['contagem', 'Em voz alta, o app soma'], ['digital', 'Secreta no celular'], ['verbal', 'A roda decide']] } },
    abstain: { group: 'votacao', label: 'Pode votar em ninguém', control: { type: 'toggle' }, when: (o) => o.voting !== 'verbal' },
    tie: { group: 'votacao', label: 'Se empatar', control: { type: 'choice', choices: [['revota', 'Vota de novo'], ['ninguem', 'Ninguém sai'], ['sorteio', 'Sorteio']] }, when: (o) => o.voting !== 'verbal' },
    reveal: { group: 'eliminacao', label: 'Mostrar o papel de quem sai', help: 'Desligado, os papéis só aparecem no fim.', control: { type: 'toggle' } },
  },
  quick: ['mode', 'infiltrators', 'narrator', 'discussion'],
  defaults: { mode: 'completo', infiltrators: 0, detectives: 1, doctors: 1, gossips: 0, guardian: false, jester: false, know: true, narrator: 'app', calmFirst: true, selfHeal: true, nightTime: 0, discussion: 180, voting: 'contagem', abstain: true, tie: 'revota', reveal: true, jesterWin: 'segue' },
  presets: [
    { id: 'casual', name: 'Casual', patch: {} },
    { id: 'rapido', name: 'Rápido', patch: { mode: 'simples', nightTime: 15, discussion: 90, calmFirst: false, tie: 'ninguem' } },
    { id: 'competitivo', name: 'Competitivo', patch: { mode: 'completo', reveal: false, voting: 'digital', discussion: 300, selfHeal: false } },
    { id: 'caos', name: 'Caos total', patch: { mode: 'completo', know: false, calmFirst: false, tie: 'sorteio', jesterWin: 'acaba', discussion: 90 } },
  ],
  brief: (o, n) => castText(cast(seats(o, n), o), seats(o, n)),
};
