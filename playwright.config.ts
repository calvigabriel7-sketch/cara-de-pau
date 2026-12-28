import { defineConfig, devices } from '@playwright/test';

/**
 * Os testes de navegação rodam sobre o build de produção, com Service Worker de verdade.
 * No computador usa o Edge instalado; no GitHub Actions, o Chromium do próprio Playwright.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/setup.ts',
  fullyParallel: true,
  workers: process.env.CI ? 3 : 9,
  retries: process.env.CI ? 1 : 0,
  // Os computadores do GitHub são mais lentos que o de casa.
  timeout: process.env.CI ? 180_000 : 60_000,
  expect: { timeout: 6_000 },
  // `github` escreve cada falha na página da execução, que qualquer um lê sem entrar na conta.
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : [['line']],
  projects: [
    { name: 'chrome', testIgnore: 'safari.spec.ts', use: process.env.CI ? {} : { channel: 'msedge' } },
    // WebKit é o motor do Safari: o mais perto de um iPhone que dá para chegar sem um.
    { name: 'safari', testMatch: 'safari.spec.ts', use: { userAgent: devices['iPhone 15'].userAgent, browserName: 'webkit' } },
  ],
  use: {
    locale: 'pt-BR',
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    trace: 'retain-on-failure',
    actionTimeout: 8_000,
  },
});
