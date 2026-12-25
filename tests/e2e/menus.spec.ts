import { readFileSync } from 'node:fs';
import { checkLayout, expect, foot, main, match, playThrough, seed, stored, test } from './kit';

interface Roster { players: { name: string }[]; groups: { name: string; players: unknown[] }[] }
const names = async (page: import('@playwright/test').Page) => (await stored<Roster>(page, 'turma')).players.map((p) => p.name);

test('cadastro: vários de uma vez, repetido, editar, ordenar, tirar e guardar', async ({ page, url }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Nome ou apelido' });
  await expect(main(page)).toBeDisabled();
  await field.fill('Ana');
  await field.press('Enter');
  await expect(field).toBeFocused();
  await field.fill('Beto, Caio, ana');
  await expect(page.getByText('ana já está na roda.')).toBeVisible();
  await page.getByRole('button', { name: 'Colar lista' }).click();
  await page.locator('.sheet textarea').fill('Duda\nEva; Fábio');
  await page.locator('.sheet .btn').click();
  expect(await names(page)).toEqual(['Ana', 'Beto', 'Caio', 'Duda', 'Eva', 'Fábio']);

  await page.getByRole('button', { name: /^Mover Caio/ }).press('ArrowUp');
  expect((await names(page)).slice(0, 3)).toEqual(['Ana', 'Caio', 'Beto']);
  // Arrastar com o dedo também reordena.
  const grip = (await page.getByRole('button', { name: /^Mover Ana/ }).boundingBox())!;
  await page.mouse.move(grip.x + 15, grip.y + 25);
  await page.mouse.down();
  await page.mouse.move(grip.x + 15, grip.y + 160, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => (await names(page)).indexOf('Ana')).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Eva', exact: true }).click();
  await page.locator('.sheet input').fill('Evinha');
  await page.getByRole('radio', { name: /^Cara 7/ }).click();
  await page.locator('.sheet .btn').last().click();
  await page.getByRole('button', { name: 'Tirar Fábio' }).click();
  const before = await names(page);
  expect(before).toContain('Evinha');
  expect(before).not.toContain('Fábio');

  await page.getByRole('button', { name: 'Salvar grupo' }).click();
  await page.locator('.sheet input').fill('Praia');
  await page.locator('.sheet .btn').click();
  await page.getByRole('button', { name: 'Limpar', exact: true }).click();
  await page.locator('.sheet').getByRole('button', { name: 'Limpar' }).click();
  expect(await names(page)).toEqual([]);
  await page.reload();
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await page.getByRole('button', { name: 'Usar um grupo salvo' }).click();
  await page.locator('.sheet').getByText('Praia').click();
  expect(await names(page)).toEqual(before);
});

test('o limite é de 24 pessoas', async ({ page, url }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await page.getByRole('textbox', { name: 'Nome ou apelido' }).fill(Array.from({ length: 27 }, (_, i) => `Pessoa ${i + 1}`).join(', '));
  expect(await names(page)).toHaveLength(24);
  await expect(page.getByText('O limite é de 24 pessoas.')).toBeVisible();
});

test('categoria própria: criar, editar, exportar, importar e jogar só com ela', async ({ page, url }) => {
  await seed(page, { players: 4, perMode: { invisivel: { timer: 0 } }, shared: { timer: 0 } });
  await page.goto(url);
  await page.getByRole('button', { name: 'Palavras' }).click();
  await page.getByRole('button', { name: 'Criar categoria' }).click();
  await page.locator('.sheet input').fill('Viagem');
  await page.locator('.sheet .btn').click();
  await page.getByRole('textbox', { name: 'Palavras novas' }).fill('Kombi do Beto | quebrou na serra | Fusca da Ana\nPousada azul');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await expect(page.locator('.item')).toHaveCount(2);
  await page.getByRole('button', { name: /^Pousada azul/ }).click();
  await page.getByRole('textbox', { name: 'Palavra parecida' }).fill('Hostel da rodoviária');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('.item').last()).toContainText('Parecida: Hostel da rodoviária');
  await checkLayout(page, 'editor de categoria');
  await page.screenshot({ path: 'test-results/etapas/editor.png' });
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();

  await page.evaluate(() => Object.defineProperty(window, 'matchMedia', { value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) }));
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar' }).click();
  const path = await (await download).path();
  expect(JSON.parse(readFileSync(path, 'utf8')).categorias[0].palavras).toHaveLength(2);

  await page.getByRole('button', { name: /^Viagem/ }).click();
  await page.getByRole('button', { name: 'Apagar categoria' }).click();
  await page.locator('.sheet').getByRole('button', { name: 'Apagar' }).click();
  await expect(page.getByRole('button', { name: /^Viagem/ })).toHaveCount(0);
  await page.getByTestId('importar').setInputFiles({ name: 'lixo.json', mimeType: 'application/json', buffer: Buffer.from('{"oi":1}') });
  await expect(page.getByText('Este arquivo não é', { exact: false })).toBeVisible();
  await page.getByTestId('importar').setInputFiles(path);
  await expect(page.getByRole('button', { name: /^Viagem/ })).toBeVisible();

  // Só a categoria da turma ligada.
  await page.reload();
  await page.getByRole('button', { name: 'Palavras' }).click();
  const all = page.getByRole('button', { name: 'Todas', exact: true });
  if (await all.isVisible()) await all.click();
  await page.getByRole('button', { name: 'Nenhuma', exact: true }).click();
  await page.getByRole('switch', { name: 'Usar Viagem' }).click();
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await page.getByRole('button', { name: 'Escolher o jogo' }).click();
  await page.locator('.booklet').filter({ hasText: 'Impostor Invisível' }).first().click();
  await main(page).click();
  const m = (await match(page))!;
  expect(['Kombi do Beto', 'Fusca da Ana', 'Pousada azul', 'Hostel da rodoviária']).toContain(m.content.truth);
  await playThrough(page);
});

test('conteúdo 18+ só liga com confirmação, e desliga na hora', async ({ page, url }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'Palavras' }).click();
  const adult = page.getByRole('switch', { name: 'Conteúdo 18+' });
  const state = () => stored<{ adult: boolean; categories: string[] }>(page, 'ajustes');
  await expect(adult).toHaveAttribute('aria-checked', 'false');
  await adult.click();
  await page.getByRole('button', { name: 'Deixar desligado' }).click();
  expect((await state()).adult).toBe(false);
  await adult.click();
  await page.getByRole('button', { name: 'Sim, somos todos maiores' }).click();
  expect((await state()).categories).toContain('adulto');
  await adult.click();
  expect((await state()).adult).toBe(false);
  expect((await state()).categories).not.toContain('adulto');
});

test('sem categorias não deixa começar e explica por quê', async ({ page, url }) => {
  await seed(page, { players: 4, categories: [] });
  await page.goto(url);
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await page.getByRole('button', { name: 'Escolher o jogo' }).click();
  await page.locator('.booklet').first().click();
  await expect(page.getByRole('alert')).toContainText('Nenhuma palavra');
  await expect(main(page)).toBeDisabled();
});

test('favoritar, recentes, sortear um modo e regras completas', async ({ page, url }) => {
  await seed(page, { players: 5, lastMode: 'classico' });
  await page.goto(url);
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await expect(page.locator('.rail-title')).toHaveText(['Clássicos', 'Investigação', 'Criativos', 'Experimentais']);
  await expect(page.locator('.booklet')).toHaveCount(14);
  await page.locator('.booklet').filter({ hasText: 'Mímica' }).click();
  await page.getByRole('button', { name: 'Favoritar' }).click();
  await page.getByRole('button', { name: 'Ver regras completas' }).click();
  await expect(page.locator('.sheet')).toContainText('Vitória.');
  await page.goBack(); // o Voltar do aparelho fecha só a folha
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.locator('.mode-head h1')).toHaveText('Mímica');
  await page.goBack();
  await expect(page.locator('.rail-title').first()).toHaveText('Favoritos');
  await page.getByRole('button', { name: 'Sortear um modo' }).click();
  await expect(page.locator('.mode-head h1')).toBeVisible();
});

test('as configurações mudam conforme o modo', async ({ page, url }) => {
  await seed(page, { players: 5, lastMode: 'classico' });
  await page.goto(url);
  const open = async (name: string) => {
    await page.getByRole('button', { name: 'Jogar', exact: true }).click();
    await page.locator('.booklet').filter({ has: page.getByRole('heading', { name, exact: true }) }).last().click();
    await page.getByRole('button', { name: 'Mais regras' }).click();
    const labels = await page.locator('.opt .lbl').allInnerTexts();
    await page.goto(url);
    return labels;
  };
  const faccoes = await open('Duas Facções');
  expect(faccoes).not.toContain('Impostores');
  expect(faccoes).not.toContain('Votação');
  const desenho = await open('Desenho Coletivo');
  expect(desenho).toContain('Traços por vez');
  expect(await open('Impostor com Pista')).toContain('Pista do impostor');
  expect(await open('Impostor Clássico')).not.toContain('Traços por vez');
});

const SCREENS: [string, (page: import('@playwright/test').Page) => Promise<void>][] = [
  ['início', async () => {}],
  ['jogadores', async (p) => { await p.getByRole('button', { name: 'Jogar', exact: true }).click(); await p.getByRole('button', { name: /Mudar/ }).click(); }],
  ['editar', async (p) => p.getByRole('button', { name: 'Gabriel', exact: true }).click()],
  ['modos', async (p) => { await p.goBack(); await p.goBack(); }],
  ['modo', async (p) => { await p.locator('.booklet').nth(3).click(); await p.getByRole('button', { name: 'Mais regras' }).click(); }],
  ['caos', async (p) => { await p.goBack(); await p.locator('.booklet').filter({ hasText: 'Caos' }).last().click(); }],
  ['categorias', async (p) => { await p.getByRole('button', { name: /^Categorias/ }).click(); }],
  ['ajustes', async (p) => { await p.goBack(); await p.goBack(); await p.goBack(); await p.getByRole('button', { name: 'Ajustes' }).click(); }],
  ['novidades', async (p) => { await p.getByRole('button', { name: 'Novidades' }).click(); }],
  ['instalar', async (p) => { await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Instalar como aplicativo' }).click(); }],
  ['placar', async (p) => { await p.goBack(); await p.goBack(); await p.getByRole('button', { name: 'Placar' }).click(); }],
];
const SIZES: [number, number, 'noite' | 'sol'][] = [[320, 568, 'noite'], [360, 640, 'sol'], [393, 852, 'noite'], [768, 1024, 'sol'], [667, 375, 'noite']];

for (const [w, h, theme] of SIZES) {
  test(`telas de menu em ${w}x${h}, tema ${theme}`, async ({ page, url }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, { players: 12, theme, lastMode: 'classico' });
    await page.goto(url);
    for (const [name, go] of SCREENS) {
      await go(page);
      await page.waitForTimeout(260);
      await checkLayout(page, `${name} ${w}x${h}`);
      await page.screenshot({ path: `test-results/etapas/menu-${w}-${name}.png` });
    }
    expect(await foot(page).count()).toBe(0);
  });
}

test('contraste de texto nos dois temas', async ({ page, url }) => {
  for (const theme of ['noite', 'sol'] as const) {
    await page.goto(url);
    const ratios = await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      const css = getComputedStyle(document.documentElement);
      const lum = (v: string) => {
        const d = document.createElement('i');
        d.style.color = css.getPropertyValue(v);
        document.body.append(d);
        const [r, g, b] = getComputedStyle(d).color.match(/\d+/g)!.map((x) => { const c = +x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
        d.remove();
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); };
      return {
        ...Object.fromEntries([['--fg', '--bg'], ['--fg-2', '--bg'], ['--fg-2', '--bg-2'], ['--fg', '--bg-2'], ['--accent', '--bg'], ['--alert', '--bg'], ['--fg-2', '--bg-3']].map(([a, b]) => [`${a} em ${b}`, ratio(a!, b!)])),
        ...Object.fromEntries(['amarelo', 'rosa', 'verde', 'azul', 'laranja', 'vermelho', 'lilas', 'branco'].map((c) => [`tinta em ${c}`, ratio('--ink', `--${c}`)])),
      };
    }, theme);
    for (const [pair, r] of Object.entries(ratios)) expect(r, `${pair} (${theme})`).toBeGreaterThanOrEqual(4.5);
  }
});
