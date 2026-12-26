import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { APP } from './src/config/app.ts';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  // Caminho relativo: o mesmo build roda na raiz de um domínio, em /repositorio/ no
  // GitHub Pages ou dentro de um WebView do Capacitor. BASE_PATH existe para exceções.
  base: process.env.BASE_PATH ?? './',
  define: { __APP_VERSION__: JSON.stringify(process.env.APP_VERSION ?? pkg.version) },
  build: { target: 'es2022', outDir: process.env.OUT_DIR ?? 'dist', chunkSizeWarningLimit: 900 },
  plugins: [
    react(),
    {
      name: 'nome-do-app-no-html',
      transformIndexHtml: (html: string) =>
        html
          .replaceAll('%APP_NAME%', APP.name)
          .replaceAll('%APP_DESCRIPTION%', APP.description)
          .replaceAll('%THEME_DARK%', APP.themeColorDark),
    },
    VitePWA({
      // "prompt": a versão nova baixa em segundo plano e espera; quem decide a hora é o jogo.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'favicon.svg'],
      manifest: {
        id: './',
        name: APP.name,
        short_name: APP.shortName,
        description: APP.description,
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: APP.themeColorDark,
        theme_color: APP.themeColorDark,
        categories: ['games', 'entertainment', 'social'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,webmanifest}'],
        globIgnores: ['splash/**'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: false,
        skipWaiting: false,
      },
    }),
  ],
  // Milhares de partidas simuladas: em máquina ocupada ou no GitHub, demoram bem mais que o padrão de 5 s.
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 120_000 },
});
