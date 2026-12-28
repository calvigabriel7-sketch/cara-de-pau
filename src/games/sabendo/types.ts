import type { Paper } from '../../engine/modes';
import type { Clock, Id } from '../../engine/types';
import type { GameState } from '../types';
import type { QuizMode, SabendoOptions } from './card';

export type Level = 'facil' | 'medio' | 'dificil' | 'especialista';
export const LEVELS: Level[] = ['facil', 'medio', 'dificil', 'especialista'];

/** Pergunta do banco. A primeira alternativa é sempre a certa; quem embaralha é o sorteio. */
export interface Question {
  id: string;
  cat: string;
  level: Level;
  text: string;
  options: [string, string, string, string];
  why: string;
  /** Nome da categoria, quando foi a turma que criou. */
  catName?: string;
  check: {
    /** Como a resposta foi conferida: refeita às cegas, comparada com uma fonte, ou escrita pela turma. */
    by: 'as cegas' | 'fonte' | 'turma';
    /** O enunciado diz de que ano ou época fala, porque a resposta depende disso. */
    dated?: true;
  };
}

export type Help = 'metade' | 'amigo' | 'trocar' | 'dobrar' | 'tempo' | 'categoria' | 'vida';
export type Result = 'certo' | 'errado' | 'tempo' | 'ninguem';

/** Quem disputa: uma pessoa, com o próprio id, ou um time. */
export interface Side {
  id: Id;
  name: string;
  members: Id[];
  paper?: Paper;
}

/** A pergunta na mesa. */
export interface Asked {
  id: string;
  cat: string;
  level: Level;
  text: string;
  options: string[];
  right: number;
  why: string;
  /** Com quem está agora. */
  by: Id;
  /** De quem era no começo, antes de passar ou ser roubada. */
  from: Id;
  shownAt: number;
  picked: number | null;
  /** Alternativas fora do jogo: cortadas pela ajuda ou já erradas por outro time. */
  gone: number[];
  result: Result | null;
  /** Quanto o placar de quem respondeu mudou. */
  gain: number;
  ms: number;
  double?: true;
  friend?: Id;
  /** Outro time tenta depois do erro do primeiro. */
  steal?: true;
  /** Vale só para voltar ao jogo, sem arriscar nada. */
  rescue?: true;
  /** Recuperou uma vida com esta resposta. */
  healed?: true;
}

export interface Tally {
  asked: number;
  right: number;
  passed: number;
  skipped: number;
  ms: number;
  streak: number;
  best: number;
  /** Por categoria: perguntas e acertos. */
  cats: Record<string, [number, number]>;
}

export interface Fight {
  a: Id;
  b: Id;
  /** Acertos em cada pergunta, na ordem; o tamanho diz quantas já respondeu. */
  hits: [boolean[], boolean[]];
  winner: Id | null;
}

export interface Bracket {
  /** Duelos de cada fase, na ordem em que acontecem. */
  phases: Fight[][];
  names: string[];
  /** Quem espera a próxima fase sem jogar esta, na ordem da chave. */
  waiting: Id[];
  /** Desafiantes que ainda não jogaram, em "quem ganha fica". */
  queue: Id[];
  /** A última fase é só para desempatar o primeiro lugar. */
  playoff?: true;
}

export interface SabendoState extends GameState<SabendoOptions> {
  /**
   * times: montar os times. chave: duelos e quem joga agora. vez: de quem é, antes da pergunta.
   * aposta: quanto arriscar. pergunta: valendo. resposta: como foi. volta: fim do tempo no relâmpago.
   */
  stage: 'times' | 'chave' | 'vez' | 'aposta' | 'pergunta' | 'resposta' | 'volta' | 'resultado';
  mode: QuizMode;
  /** Sorteio com semente guardada: as jogadas continuam sendo só estado -> estado. */
  seed: number;
  /** Perguntas que nunca saíram neste aparelho, e as que já saíram, da mais antiga para a mais nova. */
  deck: string[];
  stale: string[];
  /** Perguntas da turma que entraram neste sorteio. */
  own: Question[];
  sides: Side[];
  order: Id[];
  turn: number;
  round: number;
  /** Nível de cada rodada: igual para todos, para ninguém pegar só as fáceis. */
  plan: Level[];
  /** A próxima pergunta. Sem categoria, qualquer uma das marcadas. */
  up: { level: Level; cat: string | null };
  q: Asked | null;
  clock: Clock | null;
  /** O time ainda conversa; só depois começa o tempo de responder. */
  talking: boolean;
  score: Record<Id, number>;
  lives: Record<Id, number>;
  helps: Record<Id, Partial<Record<Help, number>>>;
  tally: Record<Id, Tally>;
  /** Volta em que cada um saiu. */
  outAt: Record<Id, number>;
  /** Quantas vezes a pergunta da mesa já passou. */
  passes: number;
  bet: number;
  bracket: Bracket | null;
  /** Rodada de desempate, só entre os empatados. */
  extra: boolean;
  /** O que ninguém acertou, para contar no fim. */
  missed: { text: string; answer: string; level: Level }[];
}
