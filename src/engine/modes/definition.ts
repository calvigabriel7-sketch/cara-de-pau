import type { ContentSource } from '../content-types';
import type { DrawMemory } from '../draw';
import type { Rng } from '../rng';
import type {
  ContentKind, Id, Match, MatchContent, MatchOptions, ModeId, ModifierId, OptionKey, Outcome, Player, RoleId, Scenario, Seat, Stage,
} from '../types';

export type ModeGroup = 'classicos' | 'investigacao' | 'criativos' | 'experimentais';
export type Paper = 'amarelo' | 'rosa' | 'verde' | 'azul' | 'laranja' | 'vermelho' | 'lilas' | 'branco';

export interface DealContext {
  players: Player[];
  options: MatchOptions;
  source: ContentSource;
  recent: readonly string[];
  memory: DrawMemory;
  rng: Rng;
}

export interface Deal {
  seats: Seat[];
  content: MatchContent;
  /** Quem recebeu papel especial, para o sorteio equilibrado. */
  special: Id[];
  scenario?: Scenario;
}

/** Ficha de apresentação: tudo o que a interface precisa para mostrar um modo. */
export interface ModeCard {
  id: ModeId;
  name: string;
  tagline: string;
  group: ModeGroup;
  paper: Paper;
  min: number;
  max: number;
  /** Duração estimada, em minutos. */
  minutes: [number, number];
  /** Passo a passo curto, na ordem em que acontece. */
  steps: string[];
  /** Quem vence e como. */
  win: string;
  /** Pontuação em uma frase. */
  score: string;
  /** Configurações exibidas, em ordem. */
  options: OptionKey[];
  defaults: Partial<MatchOptions>;
  /** Valores fixos, que não podem ser mudados neste modo. */
  forced?: Partial<MatchOptions>;
}

export interface ModeDefinition extends ModeCard {
  roles: RoleId[];
  content: ContentKind;
  /** Modificadores do Caos que funcionam com este modo. */
  modifiers: ModifierId[];
  /** `eliminacao`: tira alguém. `cenario`: aceita declarações especiais. `faccao`: cada um aponta seu grupo. */
  ballot: 'eliminacao' | 'cenario' | 'faccao';
  /** Etapa logo após a revelação. */
  play: (o: MatchOptions) => Stage;
  /** O que fazer na própria vez. */
  turn: { title: string; help: string };
  /** Mensagem de erro quando não há conteúdo compatível com as escolhas. */
  check: (source: ContentSource, options: MatchOptions, players: number) => string | null;
  deal: (ctx: DealContext) => Deal;
  /** Conteúdo novo para a próxima rodada, com os mesmos impostores. Sem isso, o segredo continua. */
  renew?: (ctx: DealContext, impostors: readonly Id[]) => Pick<Deal, 'seats' | 'content'>;
  /** Regras próprias de vitória e pontos; sem isso, valem as de eliminação. */
  judge?: (m: Match) => Outcome;
}
