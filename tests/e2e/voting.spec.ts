import type { Match } from '../../src/engine/types';
import { make } from '../unit/helpers';
import { checkLayout, expect, inject, main, match, openMatch, playThrough, resume, revealAll, seed, test } from './kit';
import type { Page } from '@playwright/test';

const bad = (m: Match) => m.seats.filter((s) => s.role !== 'comum' && s.alive).map((s) => s.player.id);
const good = (m: Match) => m.seats.filter((s) => s.role === 'comum' && s.alive).map((s) => s.player.id);
const nameOf = (m: Match, id: string) => m.seats.find((s) => s.player.id === id)!.player.name;
const row = (page: Page, name: string) => page.locator('.count li').filter({ has: page.locator('b', { hasText: new RegExp(`^${name}$`) }) });

async function toVote(page: Page, url: string, m: Match) {
  await seed(page, { players: m.seats.length });
  await inject(page, m);
  await page.goto(url);
  await resume(page);
  await main(page).click();
  await revealAll(page);
  await page.getByRole('button', { name: 'Votar', exact: true }).click();
  return (await match(page))!;
}

async function vote(page: Page, m: Match, votes: Record<string, number>) {
  for (const [id, n] of Object.entries(votes)) for (let i = 0; i < n; i++) await row(page, nameOf(m, id)).locator('.add').click();
}

test('três impostores: o app soma os votos, tira os três mais votados e diz quem ganhou', async ({ page, url }) => {
  const m = await toVote(page, url, make('classico', 9, { impostors: 3, format: 'unica' }).match);
  const [a, b, c] = bad(m), [g] = good(m);
  await expect(page.getByText('até 3 nomes')).toBeVisible();
  await expect(page.getByText('Saem os 3 mais votados.')).toBeVisible();
  await expect(main(page)).toBeDisabled();
  await vote(page, m, { [a!]: 7, [b!]: 5, [c!]: 4, [g!]: 2 });
  await expect(page.getByText('18 de 27 votos')).toBeVisible();
  await checkLayout(page, 'soma dos votos');
  await page.getByRole('button', { name: 'Apurar 18 votos' }).click();
  await expect(page.locator('.verdicts .stamp')).toHaveText(['Impostor', 'Impostor', 'Impostor']);
  await expect(page.locator('.tally .q')).toHaveText(['7', '5', '4', '2']);
  await checkLayout(page, 'três eliminados');
  await page.getByRole('button', { name: 'Ver o resultado' }).click();
  await expect(page.locator('.final h2')).toHaveText('A farsa caiu');
});

test('três impostores: errou um dos três, os impostores vencem', async ({ page, url }) => {
  const m = await toVote(page, url, make('classico', 9, { impostors: 3, format: 'unica' }, 2).match);
  const [a, b, c] = bad(m), [g] = good(m);
  await vote(page, m, { [a!]: 7, [g!]: 6, [b!]: 4, [c!]: 1 });
  await main(page).click();
  await expect(page.locator('.verdicts .stamp')).toHaveText(['Impostor', 'Inocente', 'Impostor']);
  await main(page).click();
  await expect(page.locator('.final')).toContainText(`${nameOf(m, c!)} escapou`);
  await expect(page.locator('.roll')).toContainText('saiu por engano');
});

test('empate na última vaga: quem está certo sai, e só os empatados vão ao desempate', async ({ page, url }) => {
  const m = await toVote(page, url, make('classico', 9, { impostors: 3, format: 'unica' }, 3).match);
  const [a, b, c] = bad(m), [g] = good(m);
  await vote(page, m, { [a!]: 6, [b!]: 5, [c!]: 3, [g!]: 3 });
  await main(page).click();
  await expect(page.getByRole('heading', { name: 'Empate' })).toBeVisible();
  await expect(page.locator('.stamp')).toHaveCount(0); // ninguém tem o papel mostrado antes da hora
  await expect(page.locator('.verdict')).toContainText('já saem');
  await main(page).click();
  await expect(page.locator('.count li')).toHaveCount(2);
  await vote(page, m, { [c!]: 5, [g!]: 4 });
  await main(page).click();
  await expect(page.locator('.verdicts .stamp')).toHaveText(['Impostor', 'Impostor', 'Impostor']);
  await playThrough(page);
});

test('dá para tirar voto, os limites avisam e recarregar não perde a soma', async ({ page, url }) => {
  const m = await toVote(page, url, make('classico', 4, { format: 'unica' }).match);
  const [x, y] = m.seats.map((s) => s.player.name);
  for (let i = 0; i < 3; i++) await row(page, x!).locator('.add').click();
  await row(page, x!).locator('.add').click(); // quatro pessoas: no máximo três votos em alguém
  await expect(page.locator('.toast')).toContainText('já tem o máximo');
  await expect(row(page, x!).locator('.num')).toHaveText('3');
  await row(page, y!).locator('.add').click();
  await row(page, y!).locator('.add').click();
  await expect(page.locator('.toast').last()).toContainText('Todo mundo já votou');
  await row(page, x!).locator('.less').click();
  await page.reload();
  await resume(page);
  await expect(row(page, x!).locator('.num')).toHaveText('2');
  await expect(row(page, y!).locator('.num')).toHaveText('1');
  await expect(page.getByText('3 de 4 votos')).toBeVisible();
});

test('voto secreto com três impostores: até três nomes por pessoa', async ({ page, url }) => {
  const m = await toVote(page, url, make('classico', 7, { impostors: 3, format: 'unica', voting: 'digital' }).match);
  await main(page).click();
  const names = page.locator('.crowd button');
  await expect(names).toHaveCount(6);
  for (let i = 0; i < 4; i++) await names.nth(i).click();
  await expect(page.locator('.toast')).toContainText('no máximo 3');
  await expect(page.locator('.crowd [aria-pressed="true"]')).toHaveCount(3);
  await main(page).click();
  expect((await match(page))!.vote!.ballots[m.vote!.voters[0]!]).toHaveLength(3);
  await playThrough(page);
});

test('quantidade secreta: marcar em ordem não conta quantos são', async ({ page, url }) => {
  await toVote(page, url, make('classico', 9, { impostors: 3, secretCount: true, format: 'unica', voting: 'verbal' }).match);
  await expect(page.getByText('Marque até 3, começando por quem recebeu mais dedos.')).toBeVisible();
  await page.locator('.crowd button').nth(4).click();
  await page.locator('.crowd button').nth(1).click();
  await expect(page.locator('.crowd button').nth(4).locator('.pos')).toHaveText('1º');
  await expect(page.locator('.crowd button').nth(1).locator('.pos')).toHaveText('2º');
  await checkLayout(page, 'marcar em ordem');
  for (const i of [4, 1]) await page.locator('.crowd button').nth(i).click();
  await playThrough(page);
});

test('perguntas, um por rodada: pergunta nova a cada rodada e todas no resultado', async ({ page, url }) => {
  await seed(page, { players: 8, perMode: { pergunta: { impostors: 2, format: 'eliminacao', timer: 0 } }, shared: { timer: 0 } });
  await openMatch(page, url, 'Pergunta Diferente');
  const asked = new Map<number, string>();
  let n = 0;
  const end = await playThrough(page, {
    // Primeiro sai um inocente, depois os dois impostores.
    accuse: (m) => {
      asked.set(m.round, m.content.truth);
      return [n++ === 0 ? good(m)[0]! : bad(m)[0]!];
    },
  });
  expect(end.round).toBe(3);
  expect(new Set(asked.values()).size).toBe(3);
  expect(end.outcome!.winner).toBe('grupo');
  await expect(page.locator('.truth').first()).toContainText(asked.get(3)!);
  for (const r of [1, 2]) await expect(page.locator('.section').filter({ has: page.getByRole('heading', { name: `Rodada ${r}` }) })).toContainText(asked.get(r)!);
  await page.getByRole('heading', { name: 'Rodada 2' }).scrollIntoViewIfNeeded();
  await page.locator('.body').evaluate((e) => e.scrollBy(0, 260));
  await page.screenshot({ path: 'test-results/etapas/pergunta-tres-rodadas.png' });
});

test('a opção de quem sai aparece nos modos com eliminação', async ({ page, url }) => {
  await seed(page, { players: 9 });
  for (const mode of ['Impostor Clássico', 'Impostor Invisível', 'Pergunta Diferente', 'Local Secreto', 'Sabe Demais', 'Mímica', 'Desenho Coletivo', 'História Sabotada']) {
    await page.goto(url);
    await page.getByRole('button', { name: 'Jogar', exact: true }).click();
    const next = page.getByRole('button', { name: 'Escolher o jogo' });
    await next.or(page.getByText('Escolha o jogo')).first().waitFor();
    if (await next.isVisible()) await next.click();
    await page.locator('.booklet').filter({ has: page.getByRole('heading', { name: mode, exact: true }) }).first().click();
    await expect(page.getByRole('radio', { name: 'De uma vez' }), mode).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Um por rodada' }), mode).toBeVisible();
    await expect(page.getByRole('radio', { name: 'No app' }), mode).toBeVisible();
  }
  await checkLayout(page, 'configurações');
  await page.getByRole('radio', { name: 'De uma vez' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/etapas/opcoes-votacao.png' });
});
