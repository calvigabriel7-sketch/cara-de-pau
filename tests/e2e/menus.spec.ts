import { readFileSync } from 'node:fs';
import { MODE_IDS } from '../../src/engine/modes';
import { GAMES } from '../../src/games/catalog';
import { FAMILIES, PLAY_IDS } from '../../src/games/families';
import { game, playGame } from './games-kit';
import { booklet, checkLayout, expect, main, match, openMatch, openSetup, playThrough, seed, stored, patience, test } from './kit';

interface Roster { players: { name: string }[]; groups: { name: string; players: unknown[] }[] }
const tab = (page: import('@playwright/test').Page, name: string) => page.locator('.tabs').getByRole('button', { name }).click();
const names = async (page: import('@playwright/test').Page) => (await stored<Roster>(page, 'turma')).players.map((p) => p.name);

test('cadastro: vários de uma vez, repetido, editar, ordenar, tirar e guardar', async ({ page, url }) => {
  await page.goto(url);
  await tab(page, 'Turma');
  const field = page.getByRole('textbox', { name: 'Nome ou apelido' });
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
  await tab(page, 'Turma');
  await page.locator('.group-list').getByText('Praia').click();
  expect(await names(page)).toEqual(before);
  await main(page).click();
  await expect(page.locator('.logo')).toBeVisible();
});

test('o limite é de 24 pessoas', async ({ page, url }) => {
  await page.goto(url);
  await tab(page, 'Turma');
  await page.getByRole('textbox', { name: 'Nome ou apelido' }).fill(Array.from({ length: 27 }, (_, i) => `Pessoa ${i + 1}`).join(', '));
  expect(await names(page)).toHaveLength(24);
  await expect(page.getByText('O limite é de 24 pessoas.')).toBeVisible();
});

test('categoria própria: criar, editar, exportar, importar e jogar só com ela', async ({ page, url }) => {
  await seed(page, { players: 4, perMode: { invisivel: { timer: 0 } }, shared: { timer: 0 } });
  await page.goto(url);
  await tab(page, 'Palavras');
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
  await tab(page, 'Palavras');
  const all = page.getByRole('button', { name: 'Todas', exact: true });
  if (await all.isVisible()) await all.click();
  await page.getByRole('button', { name: 'Nenhuma', exact: true }).click();
  await page.getByRole('switch', { name: 'Usar Viagem' }).click();
  await openMatch(page, url, 'Impostor Invisível');
  await expect.poll(() => match(page)).not.toBeNull();
  const m = (await match(page))!;
  expect(['Kombi do Beto', 'Fusca da Ana', 'Pousada azul', 'Hostel da rodoviária']).toContain(m.content.truth);
  await playThrough(page);
});

test('conteúdo 18+ só liga com confirmação, e desliga na hora', async ({ page, url }) => {
  await page.goto(url);
  await tab(page, 'Palavras');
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
  await openSetup(page, url, 'Impostor Clássico');
  await expect(page.getByRole('alert')).toContainText('Nenhuma palavra');
  await expect(main(page)).toBeDisabled();
});

test('ninguém precisa se cadastrar para conhecer os jogos', async ({ page, url }) => {
  await page.goto(url);
  await expect(page.locator('.fam-band h2')).toHaveText(FAMILIES.map((f) => f.name));
  await expect(page.locator('.booklet')).toHaveCount(PLAY_IDS.length);
  expect(PLAY_IDS.length).toBe(MODE_IDS.length + 11);
  await booklet(page, 'Cidade Dorme').click();
  await expect(page.locator('.specs')).toContainText('5 a 24 pessoas');
  await expect(page.locator('.steps li').first()).toBeVisible();
  // Só ao jogar o app pede gente, e diz quantas faltam.
  await main(page).click();
  await expect(page.locator('.empty')).toContainText('Cidade Dorme pede pelo menos 5 pessoas');
  await expect(main(page)).toBeDisabled();
  await page.getByRole('textbox', { name: 'Nome ou apelido' }).fill('Ana, Beto, Caio,');
  await expect(main(page)).toHaveText('Faltam 2 pessoas');
  await page.getByRole('textbox', { name: 'Nome ou apelido' }).fill('Duda, Eva,');
  await main(page).click();
  await expect(page.locator('.bar h1')).toHaveText('Cidade Dorme');
  await expect(page.locator('.cast-line')).toHaveText('Na roda: 1 infiltrado, detetive, médico e 2 cidadãos.');
  await main(page).click();
  await expect.poll(async () => (await game(page))?.stage).toBe('papeis');
  // O Voltar do aparelho pergunta antes de largar.
  await page.goBack();
  await expect(page.locator('.sheet h2')).toHaveText('Parar a partida?');
});

test('favoritar, recentes, sortear um jogo e regras durante a preparação', async ({ page, url }) => {
  await seed(page, { players: 5, lastMode: 'classico' });
  await page.goto(url);
  await booklet(page, 'Impostor Mímica').or(page.locator('.booklet').filter({ hasText: 'Mímica' }).first()).first().click();
  const name = await page.locator('.mode-head h1').innerText();
  await page.getByRole('button', { name: 'Favoritar' }).click();
  await main(page).click();
  await page.getByRole('button', { name: 'Regras', exact: true }).click();
  await expect(page.locator('.sheet')).toContainText('Vitória.');
  await page.goBack(); // o Voltar do aparelho fecha só a folha
  await expect(page.locator('.sheet')).toHaveCount(0);
  await page.goBack();
  await expect(page.locator('.mode-head h1')).toHaveText(name);
  await page.goBack();
  await expect(page.locator('.rail-title').first()).toHaveText('Favoritos');
  await expect(page.locator('.booklet').first()).toContainText(name);
  await page.getByRole('button', { name: 'Sortear um jogo' }).click();
  await expect(page.locator('.mode-head h1')).toBeVisible();
});

test('as configurações mudam conforme o jogo, em grupos, e cada um guarda as suas', async ({ page, url }) => {
  await seed(page, { players: 5 });
  const open = async (name: string) => {
    await openSetup(page, url, name);
    const short = await page.locator('.opt .lbl').count();
    await page.getByRole('button', { name: 'Mais regras' }).click();
    const labels = await page.locator('.opt .lbl').allInnerTexts();
    expect(labels.length).toBeGreaterThan(short);
    expect(new Set(labels).size).toBe(labels.length);
    return labels;
  };
  const faccoes = await open('Duas Facções');
  expect(faccoes).not.toContain('Impostores');
  expect(faccoes).not.toContain('Votação');
  expect(await open('Desenho Coletivo')).toContain('Traços por vez');
  expect(await open('Impostor Clássico')).not.toContain('Traços por vez');
  await expect(page.locator('.opt-group h3').first()).toBeVisible();

  // Um conjunto pronto muda as regras; mexer em uma delas vira Personalizado; dá para voltar.
  const chosen = page.locator('.presets [aria-checked="true"]');
  await expect(chosen).toHaveText('Casual');
  await page.getByRole('radio', { name: 'Competitivo' }).click();
  await expect(chosen).toHaveText('Competitivo');
  await page.getByRole('radiogroup', { name: 'Votação' }).getByRole('radio', { name: 'Só marcar' }).click();
  await expect(chosen).toHaveText('Personalizado');
  const mine = () => stored<{ perMode: Record<string, Record<string, unknown>> }>(page, 'ajustes').then((s) => s.perMode);
  expect((await mine()).pista ?? {}).toEqual({});
  await openSetup(page, url, 'Duvido!');
  await page.getByRole('radio', { name: '15 s' }).first().click();
  expect((await mine()).duvido).toMatchObject({ time: 15 });
  await openSetup(page, url, 'Impostor Clássico');
  await page.getByRole('button', { name: 'Mais regras' }).click();
  await page.getByRole('button', { name: 'Voltar ao padrão' }).click();
  await expect(chosen).toHaveText('Casual');
  expect((await mine()).classico).toEqual({});
  expect((await mine()).duvido).toMatchObject({ time: 15 });
});

test('trocar de jogo mantém a turma, e o grupo salvo entra com um toque', async ({ page, url }) => {
  await seed(page, { players: 4, perMode: { duvido: { lives: 1 } } });
  await openMatch(page, url, 'Duvido!');
  await playGame(page);
  await page.getByRole('button', { name: 'Outro jogo' }).click();
  await booklet(page, 'Impostor Clássico').click();
  await main(page).click();
  await expect(page.locator('.table-line')).toContainText('4 na roda');
  await page.locator('.table-line').click();
  await page.getByRole('button', { name: 'Salvar grupo' }).click();
  await page.locator('.sheet input').fill('Praia');
  await page.locator('.sheet .btn').click();
  await page.getByRole('button', { name: 'Tirar Gabriel' }).click();
  await page.getByRole('button', { name: 'Salvar grupo' }).click();
  await page.locator('.sheet input').fill('Trabalho');
  await page.locator('.sheet .btn').click();
  await main(page).click();
  await expect(page.locator('.table-line')).toContainText('3 na roda');
  await page.getByRole('group', { name: 'Grupos salvos' }).getByRole('button', { name: /Praia/ }).click();
  await expect(page.locator('.table-line')).toContainText('4 na roda');
  // Partida rápida: um toque na capa repete jogo, turma e regras.
  await page.goto(url);
  await page.getByRole('button', { name: /^Partida rápida: Duvido!, 4 pessoas/ }).click();
  await expect.poll(async () => (await game(page))?.outcome).toBeNull();
  await expect(page.locator('.play-card')).toBeVisible();
});

test('a turma escreve o próprio conteúdo e joga só com ele', async ({ page, url }) => {
  await seed(page, { players: 3 });
  await openSetup(page, url, 'Verdade ou Desafio');
  await page.getByRole('button', { name: 'Escrever as suas' }).click();
  const field = page.getByRole('textbox');
  await field.fill('Qual foi a pior viagem com {outro}?\nQuem de vocês ronca mais?');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await expect(page.locator('.item')).toHaveCount(2);
  await page.getByRole('radio', { name: 'Desafios' }).click();
  await expect(page.locator('.item')).toHaveCount(0);
  await field.fill('Imite {outro} acordando.');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByRole('button', { name: /^Editar: Imite/ }).click();
  await page.locator('.sheet textarea').fill('Imite {outro} atrasado.');
  await page.locator('.sheet').getByRole('button', { name: 'Salvar' }).click();
  await checkLayout(page, 'conteúdo próprio');
  await page.screenshot({ path: 'test-results/etapas/menu-conteudo-proprio.png' });
  await page.goBack();
  const packs = page.getByRole('group', { name: 'Nível' });
  for (const p of ['Leve', 'Engraçado']) await packs.getByRole('button', { name: p }).click();
  await expect(packs.locator('[aria-pressed="true"]')).toHaveText(['Da turma3']);
  await main(page).click();
  await page.getByRole('button', { name: 'Desafio', exact: true }).click();
  await expect(page.locator('.play-card .say')).toHaveText(/^Imite (Gabriel|Lucas|Pedro) atrasado\.$/);
});

test('pacote 18+ só aparece depois de liberado', async ({ page, url }) => {
  await seed(page, { players: 4 });
  await openSetup(page, url, 'Eu Nunca');
  const adult = page.getByRole('button', { name: GAMES.eununca.packs!.find((p) => p.adult)!.name, exact: true });
  await expect(page.getByRole('button', { name: 'Viagens' })).toBeVisible();
  await expect(adult).toHaveCount(0);
  await page.goto(url);
  await tab(page, 'Palavras');
  await page.getByRole('switch', { name: 'Conteúdo 18+' }).click();
  await page.getByRole('button', { name: 'Sim, somos todos maiores' }).click();
  await openSetup(page, url, 'Eu Nunca');
  // Liberar não liga: a roda ainda escolhe.
  await expect(adult).toHaveAttribute('aria-pressed', 'false');
});

test('campeonato: cria, mistura jogos, fecha sozinho e fica guardado', async ({ page, url }) => {
  patience(90_000);
  await seed(page, { players: 3, shared: { timer: 0 } });
  await page.goto(url);
  await tab(page, 'Placar');
  await page.getByRole('radio', { name: 'Campeonato' }).click();
  await page.getByRole('button', { name: 'Criar campeonato' }).click();
  await page.locator('.sheet input').fill('Copa da Praia');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Menos: Partidas' }).click();
  await page.locator('.sheet .btn').click();
  await expect(page.locator('.cup-title')).toHaveText('Copa da Praia');
  await openMatch(page, url, 'Duvido!');
  await playGame(page);
  await expect(page.locator('.cup-note')).toContainText('Partida 1 de 2');
  await openMatch(page, url, 'Impostor Clássico');
  await playThrough(page);
  await expect(page.locator('.cup-note')).toContainText('Copa da Praia: acabou');
  await checkLayout(page, 'fim do campeonato');
  await page.screenshot({ path: 'test-results/etapas/menu-campeonato-fim.png' });
  await page.getByRole('button', { name: 'Placar' }).click();
  await page.getByRole('radio', { name: 'Campeonato' }).click();
  await expect(page.locator('.item')).toContainText('Copa da Praia');
  await expect(page.locator('.item')).toContainText('Campeão:');
  await page.screenshot({ path: 'test-results/etapas/menu-campeonato-lista.png' });
});

type Step = [string, (page: import('@playwright/test').Page) => Promise<void>];
const back = (p: import('@playwright/test').Page) => p.locator('.bar, .mode-head').getByRole('button', { name: 'Voltar', exact: true }).last().click();
const SCREENS: Step[] = [
  ['01-capa', async () => {}],
  ['02-capa-fim', async (p) => p.locator('.fam-amigos').scrollIntoViewIfNeeded()],
  ['03-turma', async (p) => tab(p, 'Turma')],
  ['04-editar', async (p) => p.getByRole('button', { name: 'Gabriel', exact: true }).click()],
  ['05-ficha', async (p) => { await p.keyboard.press('Escape'); await back(p); await booklet(p, 'Cidade Dorme').click(); }],
  ['06-preparar-cidade', async (p) => main(p).click()],
  ['07-preparar-cidade-tudo', async (p) => { await p.getByRole('button', { name: 'Mais regras' }).click(); await p.locator('.opt-group').last().scrollIntoViewIfNeeded(); }],
  ['08-preparar-classico', async (p) => { await back(p); await back(p); await booklet(p, 'Impostor Clássico').click(); await main(p).click(); await p.getByRole('button', { name: 'Mais regras' }).click(); }],
  ['09-preparar-duvido', async (p) => { await back(p); await back(p); await booklet(p, 'Duvido!').click(); await main(p).click(); }],
  ['10-preparar-caos', async (p) => { await back(p); await back(p); await p.locator('.booklet').filter({ hasText: 'Caos' }).first().click(); await main(p).click(); await p.getByRole('button', { name: 'Mais regras' }).click(); }],
  ['10b-modalidades', async (p) => { await back(p); await back(p); await booklet(p, 'Tá Sabendo?').click(); }],
  ['10c-ficha-duelo', async (p) => p.locator('.way').filter({ hasText: 'Frente a frente' }).click()],
  ['10d-preparar-duelo', async (p) => { await main(p).click(); await p.getByRole('button', { name: 'Mais regras' }).click(); }],
  ['10e-categorias', async (p) => p.getByRole('button', { name: /^Categorias/ }).click()],
  ['11-palavras', async (p) => { await p.keyboard.press('Escape'); await back(p); await back(p); await back(p); await tab(p, 'Palavras'); }],
  ['11b-perguntas', async (p) => p.locator('.item').filter({ hasText: 'Tá Sabendo?' }).click()],
  ['11c-pergunta', async (p) => p.getByRole('button', { name: 'Nova pergunta' }).click()],
  ['12-escrever', async (p) => { await back(p); await back(p); await p.locator('.item').filter({ hasText: 'Verdade ou Desafio' }).click(); }],
  ['13-ajustes', async (p) => { await back(p); await back(p); await tab(p, 'Ajustes'); }],
  ['14-novidades', async (p) => p.getByRole('button', { name: 'Novidades' }).click()],
  ['15-instalar', async (p) => { await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Instalar como aplicativo' }).click(); }],
  ['16-placar', async (p) => { await back(p); await back(p); await tab(p, 'Placar'); }],
  ['17-campeonato', async (p) => p.getByRole('radio', { name: 'Campeonato' }).click()],
  ['18-turmas', async (p) => p.getByRole('radio', { name: 'Turmas' }).click()],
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
