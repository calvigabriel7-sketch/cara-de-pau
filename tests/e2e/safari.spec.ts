import type { ModeId, MatchOptions } from '../../src/engine/types';
import { MODES } from '../../src/engine/modes';
import { make } from '../unit/helpers';
import { GAMES } from '../../src/games/catalog';
import type { QuizMode } from '../../src/games/sabendo/card';
import type { GameId } from '../../src/games/types';
import { playGame } from './games-kit';
import { booklet, checkLayout, expect, inject, main, openMatch, playThrough, resume, seed, stored, patience, test } from './kit';

const PHONES: [number, number][] = [[375, 667], [393, 852]];
const CASES: [ModeId, number, Partial<MatchOptions>, Partial<MatchOptions>?][] = [
  ['invisivel', 5, {}, { voting: 'digital' }],
  ['pergunta', 4, {}],
  ['desenho', 4, { laps: 1 }],
  ['local', 5, {}],
  ['faccoes', 6, {}],
  ['misterioso', 5, { scenarios: ['um'] }],
];

CASES.forEach(([mode, players, options, shared], i) => {
  const [width, height] = PHONES[i % 2]!;
  test(`${MODES[mode].name} no WebKit em ${width}x${height}`, async ({ page, url }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { players, perMode: { [mode]: options }, shared, theme: i % 2 ? 'sol' : 'noite', motion: true });
    await openMatch(page, url, MODES[mode].name);
    await playThrough(page, { onStage: async (m) => void (await page.screenshot({ path: `test-results/etapas/safari-${mode}-${m.stage}.png` })) });
  });
});

const GAME_CASES: [GameId, number, object][] = [
  ['duvido', 3, { lives: 1 }],
  ['cidade', 6, { voting: 'digital' }],
  ['telefone', 4, { style: 'desenho' }],
  ['verdade', 3, { rounds: 1 }],
  ['amigos', 3, {}],
  ['quemsou', 3, { time: 30 }],
];

GAME_CASES.forEach(([id, players, options], i) => {
  const [width, height] = PHONES[i % 2]!;
  test(`${GAMES[id].name} no WebKit em ${width}x${height}`, async ({ page, url }) => {
    patience(120_000);
    if (id === 'quemsou') await page.clock.install();
    await page.setViewportSize({ width, height });
    await seed(page, { players, perMode: { [id]: options }, theme: i % 2 ? 'sol' : 'noite', motion: true });
    await openMatch(page, url, GAMES[id].name);
    await expect(page.locator('.logo, .bar h1')).toBeVisible();
    await playGame(page, async (where) => void (await page.screenshot({ path: `test-results/etapas/safari-${id}-${where}.png` })));
  });
});

const WAYS: [QuizMode, number, object][] = [
  ['classico', 3, { rounds: 2 }],
  ['tudo', 3, { rounds: 2 }],
  ['relampago', 2, { run: 30 }],
  ['equipes', 4, { rounds: 2 }],
];

WAYS.forEach(([way, players, options], i) => {
  const [width, height] = PHONES[i % 2]!;
  const { name } = GAMES.sabendo.variants!.find((v) => v.id === way)!;
  test(`Tá Sabendo?, ${name}, no WebKit em ${width}x${height}`, async ({ page, url }) => {
    patience(120_000);
    if (way === 'relampago') await page.clock.install();
    await page.setViewportSize({ width, height });
    await seed(page, { players, perMode: { [`sabendo:${way}`]: options }, theme: i % 2 ? 'sol' : 'noite', motion: way !== 'relampago' });
    await openMatch(page, url, 'Tá Sabendo?', name);
    await playGame(page, async (where) => void (await page.screenshot({ path: `test-results/etapas/safari-sabendo-${way}-${where}.png` })));
  });
});

test('menus no WebKit', async ({ page, url }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, { players: 5, lastMode: 'classico' });
  await page.goto(url);
  await page.waitForTimeout(300);
  await checkLayout(page, 'início');
  await page.screenshot({ path: 'test-results/etapas/safari-inicio.png' });
  await booklet(page, 'Cidade Dorme').click();
  await page.waitForTimeout(300);
  await checkLayout(page, 'ficha');
  await main(page).click();
  await page.getByRole('button', { name: 'Mais regras' }).click();
  await page.waitForTimeout(300);
  await checkLayout(page, 'preparar');
  await page.screenshot({ path: 'test-results/etapas/safari-preparar.png' });
  await page.goto(url);
  await page.locator('.tabs').getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('radio', { name: 'Sol forte' }).click();
  await page.waitForTimeout(300);
  await checkLayout(page, 'ajustes');
  expect((await stored<{ theme: string }>(page, 'ajustes')).theme).toBe('sol');
});

test('partida aberta volta sem mostrar segredo no WebKit', async ({ page, url }) => {
  await seed(page, { players: 4 });
  const m = make('classico', 4, {}, 3).match;
  await inject(page, m);
  await page.goto(url);
  await resume(page);
  await main(page).click();
  await page.reload();
  await resume(page);
  for (const s of m.seats) expect(await page.content()).not.toContain(s.secret.note);
});
