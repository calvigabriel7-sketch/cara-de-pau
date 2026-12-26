/** Sigilo, recuperação e isolamento de falhas nos jogos novos. */
import sharp from 'sharp';
import { answerOf, create as createCity, nightfall, orderOf, seen, sleeper, type CidadeState } from '../../src/games/cidade/engine';
import type { CidadeOptions } from '../../src/games/cidade/card';
import { GAMES } from '../../src/games/catalog';
import type { GameId } from '../../src/games/types';
import { setup } from '../unit/games-kit';
import { game, injectGame, playGame, resumeGame } from './games-kit';
import { booklet, expect, main, match, openMatch, peek, seed, stored, patience, test } from './kit';

/** Primeira noite, com a primeira pessoa em cada um dos papéis. */
function night(role: string): CidadeState {
  for (let n = 1; n < 400; n++) {
    let g = createCity(setup<CidadeOptions>('cidade', 8, { shuffleOrder: false } as Partial<CidadeOptions>, n));
    if (g.roles[g.players[0]!.id] !== role) continue;
    for (let i = 0; i < g.players.length; i++) g = seen(g);
    return { ...nightfall(g), id: 'mesma' };
  }
  throw new Error(`ninguém saiu ${role}`);
}

async function differences(a: Buffer, b: Buffer) {
  const [x, y] = await Promise.all([a, b].map((i) => sharp(i).resize({ width: 180, kernel: 'cubic' }).raw().toBuffer()));
  let n = 0;
  for (let i = 0; i < x!.length; i++) if (Math.abs(x![i]! - y![i]!) > 12) n++;
  return n;
}

test('Cidade Dorme: a noite é igual por fora para todos os papéis', async ({ browser, url }) => {
  const observe = async (role: string) => {
    const g = night(role);
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await page.addInitScript(() => {
      const log: unknown[] = ((window as unknown as { log: unknown[] }).log = []);
      navigator.vibrate = (p) => (log.push(['vibra', p]), true);
      const osc = AudioContext.prototype.createOscillator, filter = AudioContext.prototype.createBiquadFilter;
      AudioContext.prototype.createOscillator = function () { log.push('oscilador'); return osc.call(this); };
      AudioContext.prototype.createBiquadFilter = function () { log.push('ruido'); return filter.call(this); };
    });
    await seed(page, { players: 8 });
    await page.addInitScript(() => localStorage.setItem('cdp:ajustes', localStorage.getItem('cdp:ajustes')!.replace('"sound":false', '"sound":true')));
    await injectGame(page, g);
    await page.goto(url);
    await resumeGame(page);
    const shots: Buffer[] = [];
    const shot = async () => { await page.waitForTimeout(450); shots.push(await page.screenshot()); };
    const me = sleeper(g);
    await shot();
    await main(page).click();
    await shot();
    expect(await peek(page)).toContain(orderOf(g, me).main);
    await page.locator('.crowd button').nth(4).click();
    await shot();
    await main(page).click();
    await shot();
    const told = (await game(page)) as unknown as CidadeState;
    expect(await peek(page)).toContain(answerOf(told, me).main);
    await shot();
    // Fora do folheto, nada na página diz o papel.
    const html = await page.content();
    for (const text of [orderOf(g, me).main, answerOf(told, me).main]) expect(html, role).not.toContain(text);
    const log = await page.evaluate(() => (window as unknown as { log: unknown[] }).log);
    await page.close();
    return { shots, log };
  };
  const roles = ['cidadao', 'infiltrado', 'detetive', 'medico'];
  const [base, ...rest] = await Promise.all(roles.map(observe));
  expect(base!.log.length).toBeGreaterThan(0);
  for (const [i, other] of rest.entries()) {
    for (const [n, shot] of base!.shots.entries()) expect(await differences(shot, other.shots[n]!), `${roles[i + 1]}, foto ${n}`).toBe(0);
    expect(other.log, roles[i + 1]).toEqual(base!.log);
  }
  expect(await differences(base!.shots[0]!, base!.shots[1]!)).toBeGreaterThan(500);
});

const RELOADS: [GameId, number, object][] = [
  ['duvido', 3, { lives: 1 }],
  ['cidade', 6, { voting: 'digital' }],
  ['proibida', 3, {}],
  ['telefone', 4, { style: 'desenho' }],
  ['amigos', 3, {}],
  ['escolha', 3, { rounds: 5 }],
];
for (const [id, players, options] of RELOADS) {
  test(`${GAMES[id].name}: reabrir o app em cada etapa continua de onde parou`, async ({ page, url }) => {
    patience(120_000);
    await seed(page, { players, perMode: { [id]: options } });
    await openMatch(page, url, GAMES[id].name);
    await expect.poll(async () => (await game(page))?.game).toBe(id);
    const end = await playGame(page, undefined, async (g) => {
      if (g.outcome) return;
      await page.reload();
      await expect(page.getByText('Partida aberta')).toBeVisible();
      const back = (await game(page))!;
      expect({ ...back, clock: null }).toEqual({ ...g, clock: null });
      await resumeGame(page);
      await page.waitForTimeout(250);
    });
    // Recarregar no resultado não conta a partida duas vezes.
    await page.reload();
    const records = await stored<{ session: { matches: number }; history: unknown[] }>(page, 'historico');
    expect([records.session.matches, records.history.length]).toEqual([1, 1]);
    expect(end.outcome).not.toBeNull();
  });
}

test('defeito em um jogo não derruba os outros nem o placar', async ({ page, url, errors }) => {
  await seed(page, { players: 5 });
  await injectGame(page, { ...night('cidadao'), roles: null });
  await page.goto(url);
  await resumeGame(page);
  await main(page).click();
  await expect(page.locator('.bar h1')).toHaveText('Opa');
  await page.screenshot({ path: 'test-results/etapas/jogo-com-defeito.png' });
  await page.getByRole('button', { name: 'Encerrar este jogo' }).click();
  await expect(page.locator('.logo')).toBeVisible();
  await expect(page.getByText('Partida aberta')).toHaveCount(0);
  await booklet(page, 'Impostor Clássico').click();
  await main(page).click();
  await main(page).click();
  await expect.poll(async () => (await match(page))?.modeId).toBe('classico');
  errors.length = 0; // o defeito foi provocado
});
