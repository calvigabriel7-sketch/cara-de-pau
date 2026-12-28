import type { ModeId } from '../engine/types';
import type { FamilyId, GameId, PlayId } from './types';

export interface Family {
  id: FamilyId;
  name: string;
  line: string;
  games: PlayId[];
}

/** Ordem da coleção na tela inicial. */
export const FAMILIES: Family[] = [
  { id: 'impostor', name: 'Impostor', line: 'Alguém aqui está mentindo.', games: ['classico', 'pista', 'invisivel', 'misturadas', 'mimica', 'desenho', 'historia', 'misterioso', 'caos', 'roleta'] },
  { id: 'saber', name: 'Perguntas e respostas', line: 'Quem sabe, sabe. Quem não sabe, chuta.', games: ['sabendo'] },
  { id: 'deducao', name: 'Dedução social', line: 'Pergunte, observe, desconfie.', games: ['cidade', 'local', 'pergunta', 'sabedemais', 'faccoes'] },
  { id: 'desafios', name: 'Desafios e blefe', line: 'Prometeu, agora cumpra.', games: ['duvido', 'proibida', 'quemsou', 'telefone'] },
  { id: 'festa', name: 'Jogos de festa', line: 'Para conhecer o pior de cada um.', games: ['eununca', 'verdade', 'provavel', 'escolha'] },
  { id: 'amigos', name: 'Entre amigos', line: 'Quem conhece quem de verdade.', games: ['amigos'] },
];

export const GAME_IDS: GameId[] = ['cidade', 'duvido', 'proibida', 'quemsou', 'telefone', 'eununca', 'verdade', 'provavel', 'escolha', 'amigos', 'sabendo'];
export const isGame = (id: PlayId): id is GameId => (GAME_IDS as string[]).includes(id);
export const isMode = (id: PlayId): id is ModeId => !isGame(id);
export const familyOf = (id: PlayId): Family => FAMILIES.find((f) => f.games.includes(id))!;
export const PLAY_IDS: PlayId[] = FAMILIES.flatMap((f) => f.games);
