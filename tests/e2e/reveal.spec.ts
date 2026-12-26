import type { MatchOptions, ModeId } from '../../src/engine/types';
import { WORDS } from '../../src/content/words';
import { make } from '../unit/helpers';
import { expect, inject, peek, resume, seed, patience, test } from './kit';

const CASES: [string, ModeId, number, Partial<MatchOptions>][] = [
  ['classico', 'classico', 5, {}],
  ['pista', 'pista', 5, { clueLevel: 'especifica' }],
  ['blefador', 'misturadas', 6, {}],
  ['mimica-pista', 'mimica', 5, { mimicVariant: 'pista' }],
  ['desenho-pista', 'desenho', 5, { drawClue: true }],
  // Pior caso: pista e a lista de parceiros na mesma tela.
  ['pista-parceiros', 'pista', 24, { impostors: 6, impostorsKnow: true, clueLevel: 'especifica' }],
];

for (const [width, height, theme] of [[320, 568, 'noite'], [360, 640, 'sol'], [393, 852, 'noite']] as const) {
  test(`"Você é o impostor" em letra gigante e sem cortes em ${width}x${height}`, async ({ browser, url }) => {
    for (const [name, mode, players, options] of CASES) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
      const { match: m } = make(mode, players, options, 5);
      m.stage = 'revelacao';
      m.revealIndex = m.seats.findIndex((s) => s.secret.role);
      expect(m.revealIndex, name).toBeGreaterThanOrEqual(0);
      await seed(page, { players: 5, theme });
      await inject(page, m);
      await page.goto(url);
      await resume(page);
      expect(await peek(page, async () => {
        const size = (s: string) => page.locator(`.page-in ${s}`).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
        const role = await size('.role');
        const { main } = m.seats[m.revealIndex]!.secret;
        expect(role, name).toBeGreaterThanOrEqual(main ? 36 : 60);
        expect(role, name).toBeGreaterThan(2.5 * (await size('.note')));
        if (main) expect(role, name).toBeGreaterThan(await size('.main'));
        expect(await size('.note'), name).toBeGreaterThanOrEqual(11);
        await page.screenshot({ path: `test-results/etapas/papel-${width}-${name}.png` });
      })).toContain(m.seats[m.revealIndex]!.secret.role);
      await page.close();
    }
  });
}

test('todas as palavras do jogo cabem inteiras no menor celular', async ({ page, url }) => {
  patience(90_000);
  await page.setViewportSize({ width: 320, height: 568 });
  const { match: m } = make('classico', 3, {}, 1);
  m.stage = 'revelacao';
  m.revealIndex = m.seats.findIndex((s) => s.role === 'comum');
  // As mais difíceis de encaixar: as de palavra mais comprida e as de texto mais longo.
  const longest = (w: string) => Math.max(...w.split(/[\s-]+/).map((x) => x.length));
  const all = WORDS.map((w) => w.word);
  const hard = new Set([...all].sort((a, b) => longest(b) - longest(a)).slice(0, 12).concat([...all].sort((a, b) => b.length - a.length).slice(0, 8), 'Astronauta', 'Paralelepípedo'.repeat(2)));
  await seed(page, { players: 3 });
  await page.goto(url);
  for (const word of hard) {
    m.seats[m.revealIndex]!.secret.main = word;
    await page.evaluate((s) => localStorage.setItem('cdp:partida', s), JSON.stringify({ state: { match: m }, version: 2 }));
    await page.reload();
    await resume(page);
    expect(await peek(page)).toContain(word);
  }
});
