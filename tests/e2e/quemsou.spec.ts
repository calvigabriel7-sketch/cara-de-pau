/** Quem Sou Eu?: a tela inteira são dois botões, e dá para jogar sem olhar. */
import { mkdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { IDENTITIES } from '../../src/games/quemsou/content';
import type { QuemSouState } from '../../src/games/quemsou/engine';
import { runMigrations } from '../../src/store/storage';
import { GAME_MIGRATIONS } from '../../src/store/upgrade';
import { game, injectGame, playGame, press, resumeGame } from './games-kit';
import { checkLayout, expect, main, openMatch, seed, test } from './kit';

const SHOTS = 'test-results/etapas';
mkdirSync(SHOTS, { recursive: true });
const read = (v: string) => JSON.parse(readFileSync(`tests/unit/fixtures/quemsou-${v}.json`, 'utf8')) as Record<string, QuemSouState>;
const old = read('2.0.0');
const v210 = read('2.1.0');

const now = async (page: Page) => (await game(page)) as QuemSouState;
const say = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const start = async (page: Page) => {
  await say(page, 'Valendo').click();
  await expect(page.locator('.badge')).toBeVisible();
};

/** Nada na tela pode dar a entender que o app escuta ou sente o movimento. */
const plain = (page: Page) => expect(page.locator('body')).not.toContainText(/voz|inclin|movimento/i);

test('contra o relógio: em cima acerta, embaixo troca o nome', async ({ page, url }) => {
  await seed(page, { players: 3 });
  await openMatch(page, url, 'Quem Sou Eu?');
  await expect(page.getByText('Próximo nome')).toBeVisible();
  await plain(page);
  await start(page);
  await plain(page);
  const names = new Set([await page.locator('.badge').innerText()]);
  for (let i = 0; i < 3; i++) {
    await press(page, 'baixo');
    await expect.poll(async () => (await now(page)).seen).toBe(i + 1);
    names.add(await page.locator('.badge').innerText());
    await page.waitForTimeout(270);
  }
  expect(names.size).toBe(4);
  await press(page, 'cima');
  await expect.poll(async () => (await now(page)).log.map((l) => l.ok)).toEqual([false, false, false, true]);
});

test('uma por pessoa: embaixo passa a vez, e o nome volta igual sem aparecer no caminho', async ({ page, url }) => {
  await seed(page, { players: 3, perMode: { quemsou: { style: 'perguntas' } } });
  await openMatch(page, url, 'Quem Sou Eu?');
  await expect(page.getByText('Passar a vez')).toBeVisible();
  await plain(page);
  const g = await now(page);
  const order = [...g.order, ...g.order];
  for (const [i, id] of order.entries()) {
    const secret = g.quests[id]!.who.text;
    await start(page);
    await plain(page);
    await expect(page.locator('.badge')).toHaveText(secret);
    await expect(page.locator('.big-clock')).toHaveCount(0);
    await press(page, 'baixo');
    await expect(page.locator('.bar h1')).toHaveText('Passe o celular');
    // Quem passou ainda não descobriu: o nome dele some da página inteira, e o do próximo ainda não entrou.
    const html = await page.locator('body').innerHTML();
    for (const q of Object.values(g.quests)) expect(html).not.toContain(q.who.text);
    const next = g.players.find((p) => p.id === order[(i + 1) % order.length])!;
    await expect(page.locator('.on-turn')).toContainText(next.name);
  }
  await start(page);
  await press(page, 'cima');
  await expect(page.locator('.bar h1')).toHaveText('Descobriu!');
  await start(page);
  await say(page, 'Desistir').click();
  await expect(page.locator('.bar h1')).toHaveText('Não foi dessa vez');
  // Sobrou uma pessoa: não há para quem passar.
  await start(page);
  await expect(say(page, 'Passar a vez')).toBeDisabled();
  await press(page, 'baixo');
  await page.waitForTimeout(300);
  expect((await now(page)).stage).toBe('jogo');
  await press(page, 'cima');
  await say(page, 'Ver o resultado').click();
  await expect(main(page)).toHaveText('Jogar novamente');
});

test('dedo apoiado, dedo que escorrega e toque em dobro não contam', async ({ page, url }) => {
  await seed(page, { players: 2 });
  await openMatch(page, url, 'Quem Sou Eu?');
  await start(page);
  const r = (await page.locator('.halves').boundingBox())!;
  const at = (x: number, y: number, id: number) => ({ x: r.x + r.width * x, y: r.y + r.height * y, id });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchEnd' | 'touchMove', touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const seen = async () => (await now(page)).log.map((l) => l.ok);
  const grip = at(0.05, 0.9, 1);
  await touch('touchStart', [grip]);
  await page.waitForTimeout(800);
  // Com um dedo segurando o celular, o outro responde.
  await touch('touchStart', [grip, at(0.5, 0.3, 2)]);
  await touch('touchEnd', [at(0.5, 0.3, 2)]);
  await expect.poll(seen).toEqual([true]);
  await touch('touchEnd', []);
  await page.waitForTimeout(300);
  expect(await seen()).toEqual([true]);
  // Escorregou.
  await touch('touchStart', [at(0.2, 0.3, 3)]);
  await touch('touchMove', [at(0.7, 0.35, 3)]);
  await touch('touchEnd', []);
  await page.waitForTimeout(300);
  expect(await seen()).toEqual([true]);
  // Dois toques colados.
  for (const id of [4, 5]) {
    await touch('touchStart', [at(0.5, 0.7, id)]);
    await touch('touchEnd', []);
  }
  await page.waitForTimeout(300);
  expect(await seen()).toEqual([true, false]);
  await touch('touchStart', [at(0.5, 0.7, 6)]);
  await touch('touchEnd', []);
  await expect.poll(seen).toEqual([true, false, false]);
});

test('fim do tempo: uma tela só até a próxima pessoa, e dá para corrigir', async ({ page, url }) => {
  await page.clock.install();
  await seed(page, { players: 3, perMode: { quemsou: { hold: 'parado' } } });
  await openMatch(page, url, 'Quem Sou Eu?');
  await expect(page.getByText('vira de costas para o celular')).toBeVisible();
  await say(page, 'Valendo').click();
  await expect(page.getByText(/ de costas, tela para a roda$/)).toBeVisible();
  await expect(page.locator('.badge')).toBeVisible();
  await press(page, 'cima');
  await expect.poll(async () => (await now(page)).seen).toBe(1);
  await page.clock.fastForward(60_000);
  await expect(page.locator('.bar h1')).toHaveText('Tempo!');
  const g = await now(page);
  const cards = page.getByRole('group', { name: 'O que saiu' }).getByRole('button');
  await expect(cards).toHaveCount(2);
  await cards.nth(1).click();
  await expect.poll(async () => (await now(page)).points[g.order[0]!]).toBe(2);
  await start(page);
  expect(await now(page)).toMatchObject({ stage: 'jogo', turn: 1, seen: 0 });
});

test('pelo teclado, os dois botões também respondem', async ({ page, url }) => {
  await seed(page, { players: 2 });
  await openMatch(page, url, 'Quem Sou Eu?');
  await start(page);
  await say(page, 'Próximo').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await now(page)).log.map((l) => l.ok)).toEqual([false]);
});

for (const [w, h] of [[640, 360], [568, 320], [844, 390]] as const)
  test(`celular deitado em ${w}x${h}: o nome continua grande e os botões cabem`, async ({ page, url }) => {
    await page.clock.install();
    await page.setViewportSize({ width: w, height: h });
    await seed(page, { players: 2 });
    await openMatch(page, url, 'Quem Sou Eu?');
    await start(page);
    await page.clock.runFor(700);
    await checkLayout(page, 'deitado');
    await page.screenshot({ path: `${SHOTS}/quemsou-deitado-${w}.png` });
    const box = (await page.locator('.badge').boundingBox())!;
    expect(box.height).toBeGreaterThan(h * 0.45);
    for (const b of ['Acertou', 'Próximo']) {
      const r = (await say(page, b).boundingBox())!;
      expect(r.width).toBeGreaterThan(w * 0.85);
      expect(r.height).toBeGreaterThan(h * 0.3);
      expect(r.y + r.height).toBeLessThanOrEqual(h);
    }
  });

for (const [version, from, name] of [['2.0.0', 1, 'relogioFimVez'], ['2.0.0', 1, 'perguntasJogo'], ['2.1.0', 2, 'umaJogo'], ['2.1.0', 2, 'relogioFimVez']] as const)
  test(`partida aberta na ${version} (${name}) continua e termina`, async ({ page, url }) => {
    await page.clock.install();
    await seed(page, { players: 4 });
    const g = (from === 1 ? old : v210)[name]!;
    await injectGame(page, g, from);
    await page.goto(url);
    await resumeGame(page);
    // Vez que ficou aberta há dias: o tempo já acabou, e a partida segue.
    if (name === 'umaJogo') await expect(page.locator('.bar h1')).toHaveText('Não foi dessa vez');
    const end = await playGame(page);
    expect(end.id).toBe(g.id);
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
    const g = { ...runMigrations({ game: old.relogioJogo }, 1, 3, GAME_MIGRATIONS).game as QuemSouState, clock: null, card: 0, deck: names.map((text, i) => ({ id: `t${i}`, text })) };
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
      await page.waitForTimeout(260);
      await press(page, 'cima');
    }
    expect(Math.min(...sizes), 'o menor ainda se lê de longe').toBeGreaterThan(30);
  });
