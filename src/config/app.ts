/**
 * Identidade do aplicativo. Para trocar o nome do jogo, edite SOMENTE este arquivo:
 * o manifest do PWA, o título da página e todas as telas leem daqui.
 */
export const APP = {
  name: 'Cara de Pau',
  shortName: 'Cara de Pau',
  tagline: 'Jogos para a roda inteira, com um celular só.',
  description: 'Coleção de jogos para amigos: impostor, perguntas, blefe, dedução e festa, com um celular só. Grátis e sem internet.',
  themeColorDark: '#10262b',
  themeColorLight: '#ffffff',
  /**
   * Prefixo das chaves no armazenamento do aparelho.
   * NUNCA altere depois de publicado, nem se o nome mudar: os dados dos usuários ficam nele.
   */
  storagePrefix: 'cdp',
} as const;

/** Menor roda que algum jogo aceita. Cada jogo diz o próprio mínimo. */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 24;
