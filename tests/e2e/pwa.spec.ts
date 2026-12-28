import sharp from 'sharp';
import { GAME_IDS } from '../../src/games/families';
import { GAMES } from '../../src/games/catalog';
import type { GameId } from '../../src/games/types';
import { game, playGame } from './games-kit';
import { checkLayout, expect, main, match, openMatch, playThrough, seed, stored, patience, test } from './kit';

const READY = 'Pronto para jogar sem internet';
const version = (page: import('@playwright/test').Page) => page.getByText(/^Cara de Pau \d/).innerText();

test('funciona de verdade sem internet, com o servidor desligado', async ({ page, context, url, site }) => {
  patience(200_000);
  await seed(page, { players: 5, shared: { timer: 0 }, perMode: { duvido: { lives: 1 }, 'sabendo:classico': { rounds: 1 }, 'sabendo:duelo': { series: 0, best: 1 } } });
  await page.goto(url);
  await expect(page.getByText(READY)).toBeVisible();
  // O aviso só vale se cada arquivo publicado estiver mesmo guardado.
  const cached = await page.evaluate(async () => {
    const out: string[] = [];
    for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(new URL(r.url).pathname);
    return out;
  });
  for (const part of ['index.html', '.js', '.css', '900-normal', 'icon-192.png', 'manifest.webmanifest']) expect(cached.some((c) => c.includes(part)), part).toBe(true);

  await site.stop();
  await context.setOffline(true);
  site.hits.length = 0;
  await page.close();
  const again = await context.newPage();
  const errors: string[] = [];
  again.on('pageerror', (e) => errors.push(e.message));
  again.on('requestfailed', (r) => errors.push(`falhou: ${r.url()}`));
  await again.goto(url);
  await expect(again.getByText(READY)).toBeVisible();
  expect(await again.evaluate(() => document.fonts.ready.then(() => document.fonts.check('900 20px Londrina')))).toBe(true);
  for (const mode of ['Impostor Clássico', 'Desenho Coletivo']) {
    await openMatch(again, url, mode);
    await playThrough(again);
  }
  // Cada jogo novo é um arquivo à parte: todos abrem sem rede, e alguns vão até o fim.
  const plays = GAME_IDS.flatMap((id): [GameId, string | undefined][] => GAMES[id].variants?.map((v) => [id, v.name]) ?? [[id, undefined]]);
  expect(plays).toHaveLength(GAME_IDS.length + 6);
  for (const [id, way] of plays) {
    await openMatch(again, url, GAMES[id].name, way);
    await expect.poll(async () => (await game(again))?.game, id).toBe(id);
    if (id === 'duvido' || id === 'cidade' || way === 'Quiz Clássico' || way === 'Duelo') await playGame(again);
    else {
      await expect(again.locator('.foot .btn').first(), id).toBeVisible();
      await again.getByRole('button', { name: 'Encerrar a partida' }).click();
      await again.locator('.sheet').getByRole('button', { name: 'Encerrar a partida' }).click();
    }
  }
  expect(errors).toEqual([]);
  expect(site.hits).toEqual([]);
});

test('sem o cache completo, não promete que funciona offline', async ({ page, url, site, errors }) => {
  site.missing = 'sw.js';
  await page.goto(url);
  await page.waitForTimeout(1200);
  await expect(page.getByText(READY)).toHaveCount(0);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.getByText('Este navegador não permite guardar o jogo.', { exact: false })).toBeVisible();
  errors.length = 0; // o 404 foi provocado
});
test('nenhuma requisição sai para outro endereço', async ({ page, url }) => {
  const outside: string[] = [];
  page.on('request', (r) => !r.url().startsWith(new URL(url).origin) && !r.url().startsWith('blob:') && !r.url().startsWith('data:') && outside.push(r.url()));
  await seed(page, { players: 4 });
  await openMatch(page, url, 'Pergunta Diferente');
  await playThrough(page);
  expect(outside).toEqual([]);
});

test('versão nova ainda na primeira visita: atualiza sem travar', async ({ page, url, site }) => {
  site.root = 'dist-anterior';
  await seed(page, { players: 4 });
  await page.goto(url);
  await expect(page.getByText(READY)).toBeVisible();
  expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
  site.root = 'dist';
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await Promise.all([page.waitForEvent('load', { timeout: 15_000 }), page.getByRole('button', { name: 'Atualizar' }).click({ timeout: 15_000 })]);
  await expect(page.getByRole('heading', { name: 'Jogo atualizado' })).toBeVisible();
});

test('versão nova: espera a partida, avisa no fim e preserva tudo', async ({ page, url, site }) => {
  patience(80_000);
  site.root = 'dist-anterior';
  await seed(page, { players: 4, shared: { timer: 0 }, theme: 'sol' });
  await page.goto(url);
  await expect(page.getByText(READY)).toBeVisible();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  expect(await version(page)).toBe('Cara de Pau 0.9.0');
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Palavras' }).click();
  await page.getByRole('button', { name: 'Criar categoria' }).click();
  await page.locator('.sheet input').fill('Da casa');
  await page.locator('.sheet .btn').click();
  await page.getByRole('textbox', { name: 'Palavras novas' }).fill('Rede da varanda');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await openMatch(page, url, 'Impostor Clássico');
  await main(page).click();

  // Publica a versão atual com a partida em andamento e recupera a conexão.
  site.root = 'dist';
  const before = (await match(page))!;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting), { timeout: 15_000 }).toBe(true);
  expect(await match(page)).toEqual(before);
  await expect(page.getByText('Versão nova pronta')).toHaveCount(0);

  await playThrough(page);
  await expect(page.getByText('Versão nova pronta')).toBeVisible();
  await checkLayout(page, 'resultado com aviso de versão');
  const data = await Promise.all(['turma', 'categorias', 'historico'].map((k) => stored(page, k)));
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Atualizar' }).click()]);

  await expect(page.getByRole('heading', { name: 'Jogo atualizado' })).toBeVisible();
  await page.getByRole('button', { name: 'Boa' }).click();
  expect(await Promise.all(['turma', 'categorias', 'historico'].map((k) => stored(page, k)))).toEqual(data);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'sol');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  expect(await version(page)).not.toBe('Cara de Pau 0.9.0');
  // Nada da versão antiga continua guardado.
  await expect.poll(() => page.evaluate(async () => {
    const urls = (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat();
    return urls.filter((u) => /assets\/index-.*\.js/.test(u)).length;
  })).toBe(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Jogo atualizado' })).toHaveCount(0);
});

test('o navegador aceita instalar, e os ícones têm o tamanho que o manifesto diz', async ({ page, context, url }) => {
  await page.goto(url);
  await expect(page.getByText(READY)).toBeVisible();
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  // O perfil anônimo dos testes nunca instala; qualquer outro motivo seria defeito nosso.
  expect(installabilityErrors.map((e) => e.errorId).filter((e) => e !== 'in-incognito')).toEqual([]);

  const manifest = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)).json());
  expect(manifest).toMatchObject({ name: 'Cara de Pau', short_name: 'Cara de Pau', display: 'standalone', lang: 'pt-BR', orientation: 'portrait' });
  expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
  const links = await page.evaluate(() => [...document.querySelectorAll<HTMLLinkElement>('link[rel=apple-touch-icon], link[rel=apple-touch-startup-image], link[rel=icon]')].map((l) => ({ href: l.href, media: l.media })));
  expect(links.length).toBeGreaterThan(10);
  for (const i of manifest.icons) {
    const meta = await sharp(await (await page.request.get(url + i.src)).body()).metadata();
    expect(`${meta.width}x${meta.height}`).toBe(i.sizes);
  }
  for (const l of links) {
    const res = await page.request.get(l.href);
    expect(res.status(), l.href).toBe(200);
    const [, w, h, d] = l.media.match(/device-width: (\d+)px.*device-height: (\d+)px.*ratio: (\d)/) ?? [];
    if (!w) continue;
    const meta = await sharp(await res.body()).metadata();
    expect([meta.width, meta.height], l.href).toEqual([+w * +d!, +h! * +d!]);
  }
});

test('botão de instalar usa o convite do navegador', async ({ page, url }) => {
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'Turma' })).toBeVisible(); // sem convite, não oferece
  await page.evaluate(() => {
    const e = Object.assign(new Event('beforeinstallprompt'), { prompt: async () => void ((window as unknown as { asked: boolean }).asked = true), userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(e);
  });
  await page.getByRole('button', { name: 'Instalar' }).click();
  expect(await page.evaluate(() => (window as unknown as { asked: boolean }).asked)).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(page.getByRole('button', { name: 'Instalar' })).toHaveCount(0);
});

test('no iPhone mostra o passo a passo do Safari; instalado, some', async ({ browser, url }) => {
  const iphone = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', viewport: { width: 393, height: 852 } };
  const a = await browser.newPage(iphone);
  await a.goto(url);
  await a.getByRole('button', { name: 'Instalar' }).click();
  await expect(a.locator('.phone-steps')).toContainText('Adicionar à Tela de Início');
  await a.screenshot({ path: 'test-results/etapas/instalar-iphone.png' });
  await a.close();
  const b = await browser.newPage(iphone);
  await b.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await b.goto(url);
  await expect(b.getByRole('button', { name: 'Turma' })).toBeVisible();
  await expect(b.getByRole('button', { name: 'Instalar' })).toHaveCount(0);
  await b.close();
});
