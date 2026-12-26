import sharp from 'sharp';
import { make } from '../unit/helpers';
import { expect, headline, inject, main, match, peek, resume, seed, setHidden, test } from './kit';

const press = async (page: import('@playwright/test').Page) => {
  await page.waitForTimeout(520);
  const r = (await page.locator('.hold').boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await expect(page.locator('.hold')).toHaveClass(/open/);
};

test.beforeEach(async ({ page, url }) => {
  await seed(page, { players: 5, motion: true });
  await inject(page, make('classico', 5, {}, 7).match);
  await page.goto(url);
  await resume(page);
  await main(page).click();
});

test('o segredo só existe na página enquanto o dedo segura', async ({ page }) => {
  const m = (await match(page))!;
  const secrets = [...new Set(m.seats.map(headline))];
  expect(secrets).toHaveLength(2);
  for (const seat of m.seats) {
    await expect(page.locator('.cover .name')).toHaveText(seat.player.name);
    const closed = await page.content();
    for (const s of secrets) expect(closed).not.toContain(s);
    expect(await peek(page)).toContain(headline(seat));
    const after = await page.content();
    for (const s of secrets) expect(after).not.toContain(s);
    await main(page).click();
  }
});

test('esconde ao trocar de aba, bloquear a tela, perder o foco ou cancelar o toque', async ({ page }) => {
  const hides: [string, () => Promise<unknown>][] = [
    ['visibilidade', () => setHidden(page, true)],
    ['blur', () => page.evaluate(() => window.dispatchEvent(new Event('blur')))],
    ['pagehide', () => page.evaluate(() => window.dispatchEvent(new Event('pagehide')))],
    ['toque cancelado', () => page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel')))],
  ];
  for (const [name, hide] of hides) {
    await press(page);
    await hide();
    await expect(page.locator('.hold'), name).not.toHaveClass(/open/);
    await expect(page.locator('.page-in'), name).toBeEmpty();
    await page.mouse.up();
    await setHidden(page, false);
  }
});

test('não há como voltar para o segredo de quem já passou', async ({ page }) => {
  const m = (await match(page))!;
  await peek(page);
  await main(page).click();
  await expect(page.locator('.cover .name')).toHaveText(m.seats[1]!.player.name);
  await expect(page.getByRole('button', { name: 'Voltar', exact: true })).toHaveCount(0);
  // Voltar do aparelho só abre a pergunta de sair.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Parar a partida?' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuar jogando' }).click();
  await expect(page.locator('.cover .name')).toHaveText(m.seats[1]!.player.name);
  expect((await match(page))!.revealIndex).toBe(1);
});

test('com o dedo de verdade: toque longo mantém aberto, soltar fecha', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await page.waitForTimeout(520);
  const r = (await page.locator('.hold').boundingBox())!;
  const at = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await expect(page.locator('.hold')).toHaveClass(/open/);
  // Dedo treme um pouco e passa do tempo em que o Android abriria o menu de contexto.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x + 6, y: at.y + 14 }] });
  await page.waitForTimeout(1400);
  await expect(page.locator('.hold')).toHaveClass(/open/);
  await expect(page.locator('.page-in :is(.role, .main):not(:empty)').first()).toBeVisible();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.hold')).not.toHaveClass(/open/);
  await expect(page.locator('.page-in')).toBeEmpty();
  await expect(main(page)).toBeEnabled();
});

test('toque rápido demais na passagem não abre o folheto do próximo', async ({ page }) => {
  await peek(page);
  await main(page).click();
  const r = (await page.locator('.hold').boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await expect(page.locator('.hold')).not.toHaveClass(/open/);
  await page.mouse.up();
});

test('fechar e reabrir o app nunca mostra o segredo', async ({ page }) => {
  await press(page);
  const secret = headline((await match(page))!.seats[0]!);
  expect(secret).not.toBe('');
  await page.reload();
  expect(await page.content()).not.toContain(secret);
  await expect(page.getByText('Partida aberta')).toBeVisible();
  await resume(page);
  await expect(page.locator('.hold')).not.toHaveClass(/open/);
  expect(await page.locator('body').innerText()).not.toContain(secret);
  expect((await match(page))!.revealIndex).toBe(0);
});

/** Conta pontos visivelmente diferentes. Reduz antes, porque o contorno das curvas oscila até entre duas telas iguais. */
async function differences(a: Buffer, b: Buffer) {
  const [x, y] = await Promise.all([a, b].map((i) => sharp(i).resize({ width: 180, kernel: 'cubic' }).raw().toBuffer()));
  expect(x!.length).toBe(y!.length);
  let n = 0;
  for (let i = 0; i < x!.length; i++) if (Math.abs(x![i]! - y![i]!) > 12) n++;
  return n;
}

test('por fora, impostor e grupo são idênticos: pixels, som, vibração e tempo', async ({ browser, url }) => {
  // Mesma pessoa, mesma posição e mesma cara; só o papel muda.
  const { match: a } = make('classico', 3, {}, 1);
  const swap = structuredClone(a);
  const [first, second] = [swap.seats[0]!, swap.seats.find((s) => s.role !== swap.seats[0]!.role)!];
  const { role, item, secret } = first;
  Object.assign(first, { role: second.role, item: second.item, secret: second.secret });
  Object.assign(second, { role, item, secret });
  expect(a.seats[0]!.role).not.toBe(swap.seats[0]!.role);

  const observe = async (m: typeof a) => {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await page.addInitScript(() => {
      const log: unknown[] = ((window as unknown as { log: unknown[] }).log = []);
      navigator.vibrate = (p) => (log.push(['vibra', p]), true);
      const osc = AudioContext.prototype.createOscillator, filter = AudioContext.prototype.createBiquadFilter;
      AudioContext.prototype.createOscillator = function () { log.push('oscilador'); return osc.call(this); };
      AudioContext.prototype.createBiquadFilter = function () { log.push('ruido'); return filter.call(this); };
    });
    await seed(page, {});
    await page.addInitScript(() => localStorage.setItem('cdp:ajustes', localStorage.getItem('cdp:ajustes')!.replace('"sound":false', '"sound":true')));
    await inject(page, m);
    await page.goto(url);
    await resume(page);
    await main(page).click();
    await page.waitForTimeout(520);
    const card = page.locator('.hold');
    const before = await page.screenshot();
    await page.evaluate(() => void ((window as unknown as { log: unknown[] }).log.length = 0));
    const r = (await card.boundingBox())!;
    await page.mouse.move(r.x + 40, r.y + 40);
    await page.mouse.down();
    const style = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.cover')!); return [c.transition, c.backgroundColor, document.querySelectorAll('.hold *').length, document.querySelector('.thumb')!.textContent]; });
    await page.waitForTimeout(400);
    await page.mouse.up();
    await page.waitForTimeout(100);
    const after = await page.screenshot();
    const log = await page.evaluate(() => (window as unknown as { log: unknown[] }).log);
    await page.close();
    return { before, after, style, log };
  };
  const [x, y] = [await observe(a), await observe(swap)];
  expect(await differences(x.before, y.before), 'tela antes de abrir').toBe(0);
  expect(await differences(x.after, y.after), 'tela depois de soltar').toBe(0);
  // Prova de que a comparação enxerga: o botão que acende depois de ver já conta como diferença.
  expect(await differences(x.before, x.after)).toBeGreaterThan(500);
  expect(x.style).toEqual(y.style);
  expect(x.log.length).toBeGreaterThan(0);
  expect(x.log).toEqual(y.log);
});
