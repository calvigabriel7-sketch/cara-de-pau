/**
 * Identidade do aplicativo. Para trocar o nome do jogo, edite SOMENTE este arquivo:
 * o manifest do PWA, o título da página e todas as telas leem daqui.
 */
export const APP = {
  name: 'Cara de Pau',
  shortName: 'Cara de Pau',
  tagline: 'Quem mente melhor, ganha.',
  description: 'Jogos de blefe para a roda inteira com um celular só. Funciona sem internet.',
  themeColorDark: '#10262b',
  themeColorLight: '#ffffff',
  /**
   * Prefixo das chaves no armazenamento do aparelho.
   * NUNCA altere depois de publicado, nem se o nome mudar: os dados dos usuários ficam nele.
   */
  storagePrefix: 'cdp',
} as const;

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 24;
