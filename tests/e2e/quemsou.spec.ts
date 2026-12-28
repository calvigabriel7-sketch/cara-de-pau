/** Quem Sou Eu? sem tocar na tela: o celular na testa responde pelo movimento. O sensor aqui é simulado. */
import { mkdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { IDENTITIES } from '../../src/games/quemsou/content';
import type { QuemSouState } from '../../src/games/quemsou/engine';
import { runMigrations } from '../../src/store/storage';
import { GAME_MIGRATIONS } from '../../src/store/upgrade';
import { game, injectGame, lean, playGame, resumeGame } from './games-kit';
import { checkLayout, expect, main, openMatch, seed, test } from './kit';

const SHOTS = 'test-results/etapas';
mkdirSync(SHOTS, { recursive: true });
const old = JSON.parse(readFileSync('tests/unit/fixtures/quemsou-2.0.0.json', 'utf8')) as Record<string, QuemSouState>;

const now = async (page: Page) => (await game(page)) as QuemSouState;
const say = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const start = async (page: Page) => {
  await say(page, 'Valendo').click();
  await expect(page.locator('.badge')).toBeVisible();
};

test('inclinar para cima acerta, para baixo troca, e segurar inclinado não conta de novo', async ({ page, url }) => {
  await page.clock.install();
  await seed(page, { players: 3, perMode: { quemsou: { time: 60 } }, motion: true });
  await openMatch(page, url, 'Quem Sou Eu?');
  await expect(page.getByText('Acertou, tela para cima. Próximo, tela para baixo.')).toBeVisible();
  // Tocou em "Valendo" com o celular na mão, tela para cima: isso não pode valer acerto.
  await lean(page, 25);
  await start(page);
  await lean(page, 25);
  await lean(page, 10);
  expect((await now(page)).seen).toBe(0);
  const first = await page.locator('.badge').innerText();
  await lean(page, 88);
  await expect(page.getByText('Quem está na roda toca nos botões.')).toHaveCount(0);
  for (const b of [60, 40, 20, 5, 20]) await lean(page, b);
  await expect.poll(async () => (await now(page)).log.map((l) => l.ok)).toEqual([true]);
  await expect(page.locator('.badge')).not.toHaveText(first);
  await expect(page.locator('.answered.cima')).toHaveText('Acertou!');
  // Deitado também vale.
  await lean(page, 0, 90);
  await lean(page, 180, 10);
  await expect.poll(async () => (await now(page)).log.map((l) => l.ok)).toEqual([true, false]);
  await page.clock.runFor(900);
  await checkLayout(page, 'valendo');
  await page.screenshot({ path: `${SHOTS}/quemsou-gesto.png` });
  await page.clock.fastForward(60_000);

  // Uma tela só entre uma pessoa e outra, com o que saiu para corrigir.
  await expect(page.locator('.bar h1')).toHaveText('Tempo!');
  const g = await now(page);
  const cards = page.getByRole('group', { name: 'O que saiu' }).getByRole('button');
  await expect(cards).toHaveCount(3);
  await cards.nth(2).click();
  await expect.poll(async () => (await now(page)).points[g.order[0]!]).toBe(2);
  await expect(cards.nth(2)).toHaveAttribute('aria-pressed', 'true');
  // Inclinar aqui não muda nada.
  await lean(page, 90);
  await lean(page, 0);
  expect((await now(page)).stage).toBe('fimVez');
  await start(page);
  expect(await now(page)).toMatchObject({ stage: 'jogo', turn: 1, seen: 0 });
});

test('iPhone: o acesso ao movimento é pedido no toque, e negar deixa os botões', async ({ page, url }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { asked: boolean[]; DeviceOrientationEvent: object };
    w.asked = [];
    w.DeviceOrientationEvent = Object.assign(function () {}, { requestPermission: async () => { w.asked.push(navigator.userActivation?.isActive ?? true); return 'denied'; } });
  });
  await seed(page, { players: 2 });
  await openMatch(page, url, 'Quem Sou Eu?');
  await expect(page.getByText('toque em Permitir')).toBeVisible();
  const asked = () => page.evaluate(() => (window as unknown as { asked: boolean[] }).asked);
  expect(await asked()).toEqual([]);
  await start(page);
  expect(await asked()).toEqual([true]);
  await expect(page.getByText('Quem está na roda toca nos botões.')).toBeVisible();
  await say(page, 'Acertou').click();
  await say(page, 'Próximo').click();
  await expect.poll(async () => (await now(page)).log.map((l) => l.ok)).toEqual([true, false]);
});

test('celular parado: quem joga vira de costas, e o movimento não responde', async ({ page, url }) => {
  await seed(page, { players: 3, perMode: { quemsou: { hold: 'parado' } } });
  await openMatch(page, url, 'Quem Sou Eu?');
  await expect(page.getByText('vira de costas para o celular')).toBeVisible();
  await expect(page.getByText('tela para cima')).toHaveCount(0);
  await say(page, 'Valendo').click();
  await expect(page.getByText(/ de costas, tela para a roda$/)).toBeVisible();
  await expect(page.locator('.badge')).toBeVisible();
  await lean(page, 90);
  await lean(page, 0);
  await page.waitForTimeout(150);
  expect((await now(page)).seen).toBe(0);
});

test('desligado nas regras, o movimento não responde', async ({ page, url }) => {
  await seed(page, { players: 2, perMode: { quemsou: { tilt: false } } });
  await openMatch(page, url, 'Quem Sou Eu?');
  await start(page);
  await lean(page, 90);
  await lean(page, 0);
  await page.waitForTimeout(150);
  expect((await now(page)).seen).toBe(0);
});

for (const [w, h] of [[640, 360], [568, 320], [844, 390]] as const)
  test(`celular deitado em ${w}x${h}: o nome continua grande e os botões cabem`, async ({ page, url }) => {
    await page.clock.install();
    await page.setViewportSize({ width: w, height: h });
    await seed(page, { players: 2 });
    await openMatch(page, url, 'Quem Sou Eu?');
    await start(page);
    await lean(page, 0, 90);
    await page.clock.runFor(700);
    await checkLayout(page, 'deitado');
    await page.screenshot({ path: `${SHOTS}/quemsou-deitado-${w}.png` });
    const box = (await page.locator('.badge').boundingBox())!;
    expect(box.height).toBeGreaterThan(h * 0.4);
    for (const b of ['Acertou', 'Próximo']) {
      const r = (await say(page, b).boundingBox())!;
      expect(r.y + r.height).toBeLessThanOrEqual(h);
    }
  });

for (const name of ['relogioFimVez', 'perguntasJogo'] as const)
  test(`partida aberta na 2.0.0 (${name}) continua e termina`, async ({ page, url }) => {
    await page.clock.install();
    await seed(page, { players: 4 });
    await injectGame(page, old[name]!, 1);
    await page.goto(url);
    await resumeGame(page);
    const end = await playGame(page);
    expect(end.id).toBe(old[name]!.id);
    await expect(page.locator('.final h2')).toHaveText(end.outcome!.title);
    await expect(main(page)).toHaveText('Jogar novamente');
  });

/** Os nomes mais difíceis: a palavra mais comprida e o texto mais comprido. */
const longest = (n: number) => {
  const all = [...new Set(IDENTITIES.map((c) => c.text))];
  const word = (t: string) => Math.max(...t.split(/[\s-]/).map((w) => w.length));
  return [...new Set([...[...all].sort((a, b) => word(b) - word(a)).slice(0, n), ...[...all].sort((a, b) => b.length - a.length).slice(0, n), 'Boi', 'Iara'])];
};

for (const [w, h] of [[320, 568], [360, 640], [568, 320], [844, 390]] as const)
  test(`em ${w}x${h}, nenhum nome quebra no meio nem sai do cartão`, async ({ page, url }) => {
    const names = longest(25);
    await page.setViewportSize({ width: w, height: h });
    await seed(page, { players: 3 });
    const g = { ...runMigrations({ game: old.relogioJogo }, 1, 2, GAME_MIGRATIONS).game as QuemSouState, clock: null, card: 0, deck: names.map((text, i) => ({ id: `t${i}`, text })) };
    await injectGame(page, g);
    await page.goto(url);
    await resumeGame(page);
    const sizes: number[] = [];
    for (const text of names) {
      await expect(page.locator('.badge b')).toHaveText(text);
      const r = await page.locator('.badge').evaluate((el) => {
        const b = el.querySelector('b')!;
        return { over: b.scrollWidth - b.clientWidth, tall: b.offsetHeight - el.clientHeight, size: parseFloat(getComputedStyle(b).fontSize) };
      });
      expect(r.over, text).toBeLessThanOrEqual(1);
      expect(r.tall, text).toBeLessThanOrEqual(0);
      sizes.push(r.size);
      await say(page, 'Acertou').click();
    }
    expect(Math.min(...sizes), 'o menor ainda se lê de longe').toBeGreaterThan(30);
  });
