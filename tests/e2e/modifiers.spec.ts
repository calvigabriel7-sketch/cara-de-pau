import { MODIFIERS } from '../../src/engine/modifiers';
import type { BaseModeId, ModifierId } from '../../src/engine/types';
import { make } from '../unit/helpers';
import { expect, inject, main, playThrough, resume, revealAll, seed, test } from './kit';

/** Procura uma partida de Caos com a regra pedida. O sorteio é do motor; só a semente muda. */
function chaosWith(id: ModifierId, bases: BaseModeId[]) {
  for (let s = 1; s < 3000; s++) {
    const { match } = make('caos', 4, { chaosIntensity: 'leve', chaosBases: bases }, s);
    if (match.modifiers[0] === id) return match;
  }
  throw new Error(`Nenhuma partida com ${id}`);
}

for (const id of Object.keys(MODIFIERS) as ModifierId[]) {
  test(`Caos com ${MODIFIERS[id].name}`, async ({ page, url }) => {
    await seed(page, { players: 4 });
    await inject(page, chaosWith(id, ['classico', 'invisivel']));
    await page.goto(url);
    await resume(page);
    await expect(page.locator('.rule')).toContainText(MODIFIERS[id].rule);
    if (id === 'dicaProibida') await expect(page.locator('.rule .ban')).not.toBeEmpty();
    const seen: string[] = [];
    const end = await playThrough(page, {
      onStage: async (m) => {
        seen.push(m.stage);
        if (m.stage === 'turnos') {
          await expect(page.locator('.reminder')).toContainText(id === 'dicaProibida' ? m.content.forbidden! : MODIFIERS[id].name);
          await page.screenshot({ path: `test-results/etapas/regra-${id}.png` });
        }
      },
    });
    if (id === 'interrogatorio') expect(seen).toContain('interrogatorio');
    if (id === 'ordemMaluca') expect(end.lap).toBe(2);
    if (id === 'acusacaoFinal') expect(end.lap).toBe(3);
    if (id === 'emoji') expect(Object.keys(end.emojis)).toHaveLength(4);
  });
}

test('Três Segundos: o tempo acaba sozinho, avisa e a vez passa', async ({ page, url }) => {
  await seed(page, { players: 4 });
  await inject(page, chaosWith('tresSegundos', ['classico']));
  await page.goto(url);
  await resume(page);
  await main(page).click();
  await revealAll(page);
  await page.getByRole('button', { name: 'Valendo' }).click();
  await expect(page.locator('.clock .time')).toHaveText('0:00', { timeout: 4500 });
  await main(page).click();
  await expect(page.getByRole('button', { name: 'Valendo' })).toBeVisible();
});
