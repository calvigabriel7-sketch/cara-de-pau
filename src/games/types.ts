/**
 * Contrato dos jogos que não são de impostor. Cada um mora em `src/games/<id>/`:
 *
 *   card.ts     apresentação e configurações (sempre carregado, por isso leve)
 *   engine.ts   regras puras, estado -> estado, sem React, relógio nem armazenamento
 *   content.ts  o que é sorteado
 *   View.tsx    telas
 *   index.ts    junta tudo; só é carregado quando alguém abre o jogo
 */
import type { ComponentType } from 'react';
import type { Paper } from '../engine/modes';
import type { OptionMeta, Preset } from '../engine/option-types';
import type { Rng } from '../engine/rng';
import type { Id, ModeId, Player } from '../engine/types';

export type GameId = 'cidade' | 'eununca' | 'verdade' | 'provavel' | 'escolha' | 'duvido' | 'proibida' | 'quemsou' | 'telefone' | 'amigos' | 'sabendo';

/** Qualquer coisa que se joga no app: um modo de impostor ou um dos outros jogos. */
export type PlayId = ModeId | GameId;

export type FamilyId = 'impostor' | 'deducao' | 'festa' | 'desafios' | 'amigos' | 'saber';

export interface PackInfo {
  id: string;
  name: string;
  /** Só entra com o conteúdo 18+ liberado. */
  adult?: boolean;
}

/** Tipo de conteúdo que a turma pode escrever para o jogo. */
export interface CustomKind {
  id: string;
  /** Nome no plural, para títulos: "Verdades". */
  name: string;
  placeholder: string;
  /** Explica o formato, quando não é só uma linha de texto. */
  help?: string;
}

export interface CustomItem {
  id: string;
  kind: string;
  text: string;
}

/** Pacote com o que a turma escreveu. */
export const OWN_PACK = 'proprios';

/** Um jeito de jogar o mesmo jogo, com regras, limites e escolhas salvas em separado. */
export interface Variant<O extends object = object> {
  id: string;
  name: string;
  tagline: string;
  paper: Paper;
  min: number;
  max: number;
  minutes: [number, number];
  steps: string[];
  win: string;
  score: string;
  /** As configurações que valem aqui; as outras nem aparecem. */
  keys: (keyof O & string)[];
  quick: (keyof O & string)[];
  /** O que muda em relação ao padrão do jogo. */
  defaults: Partial<O>;
  presets: Preset<O>[];
}

export interface GameCard<O extends object = object> {
  id: GameId;
  name: string;
  tagline: string;
  paper: Paper;
  min: number;
  max: number;
  minutes: [number, number];
  steps: string[];
  win: string;
  score: string;
  options: { [K in keyof O]: OptionMeta<O> };
  /** As poucas configurações que ficam à vista. */
  quick: (keyof O & string)[];
  defaults: O;
  presets: Preset<O>[];
  packs?: PackInfo[];
  custom?: CustomKind[];
  /** Modalidades. Quem as tem guarda a escolhida na opção `mode`. */
  variants?: Variant<O>[];
  /** O que essas escolhas dão para esse número de pessoas, quando ajuda a decidir. */
  brief?: (o: O, players: number) => string;
}

/** Perguntas de conhecimento respondidas por uma pessoa. */
export interface QuizLine {
  asked: number;
  right: number;
  ms: number;
  cats: Record<string, [asked: number, right: number]>;
}

export interface GameOutcome {
  title: string;
  reason: string;
  /** Vazio quando o jogo não tem vencedor. */
  winners: Id[];
  /** Colocação, do primeiro ao último; empatados dividem o lugar. Vazio quando não há disputa. */
  ranking: Id[][];
  /** Pontos do próprio jogo, na escala dele. */
  points: Record<Id, number>;
  highlights: string[];
  /** Frase para o histórico: a palavra, a pergunta final, o placar. */
  truth: string;
  tone: 'vitoria' | 'queda' | 'festa';
  /** Quem só conduziu: não ganha nem perde. */
  bench?: Id[];
  /** Modalidade jogada, para o histórico. */
  variant?: string;
  /** Só em jogos de pergunta: entra nas estatísticas de cada um. */
  quiz?: Record<Id, QuizLine>;
}

export interface GameState<O extends object = object> {
  id: string;
  game: GameId;
  /** Número da partida na sessão. */
  number: number;
  players: Player[];
  options: O;
  stage: string;
  outcome: GameOutcome | null;
  /** Conteúdo já mostrado, para não repetir nas próximas partidas. */
  used: string[];
}

export interface Setup<O extends object> {
  players: Player[];
  options: O;
  number: number;
  /** Conteúdo já visto neste jogo, do mais antigo ao mais novo. */
  recent: readonly string[];
  custom: CustomItem[];
  adult: boolean;
  rng: Rng;
  /** A partida que acabou agora, se a turma pediu outra igual. */
  before?: GameState | null;
}

export type Play<S> = (move: (g: S) => S) => void;

export interface GameModule<O extends object = object, S extends GameState<O> = GameState<O>> {
  /** Por que não dá para começar com essas escolhas, além do número de pessoas. */
  problem: (s: Pick<Setup<O>, 'options' | 'custom' | 'adult' | 'players'>) => string | null;
  create: (s: Setup<O>) => S;
  View: ComponentType<{ game: S; play: Play<S> }>;
  /** O que mostrar no resultado além da colocação. */
  Recap?: ComponentType<{ game: S }>;
  /** Substitui a lista de colocação, quando o jogo tem um jeito próprio de mostrar. */
  Podium?: ComponentType<{ game: S }>;
}

export type AnyCard = GameCard<Record<string, never>>;
export type AnyModule = GameModule<object, GameState>;
