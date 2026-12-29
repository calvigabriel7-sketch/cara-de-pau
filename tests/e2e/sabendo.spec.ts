/** Tá Sabendo?: o que é só dele. As partidas inteiras de cada modalidade estão em `games.spec.ts`. */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { GAMES } from '../../src/games/catalog';
import type { QuizMode, SabendoOptions } from '../../src/games/sabendo/card';
import type { SabendoState } from '../../src/games/sabendo/types';
import { game, missOf, playGame, reply } from './games-kit';
import { booklet, checkLayout, expect, main, openMatch, openSetup, patience, seed, stored, test } from './kit';

const NAME = 'Tá Sabendo?';
const wayName = (id: QuizMode) => GAMES.sabendo.variants!.find((v) => v.id === id)!.name;
const now = async (page: Page) => (await game(page)) as SabendoState;
const say = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/etapas/sabendo-${name}.png` });

/** Abre a modalidade e para na primeira pergunta. */
async function ask(page: Page, url: string, way: QuizMode, players: number, options: Partial<SabendoOptions> = {}): Promise<SabendoState> {
  await seed(page, { players, perMode: { [`sabendo:${way}`]: options } });
  await openMatch(page, url, NAME, wayName(way));
  await expect.poll(async () => (await now(page))?.stage).toBeTruthy();
  for (let i = 0; i < 4 && (await now(page)).stage !== 'pergunta'; i++) {
    const before = (await now(page)).stage;
    await main(page).click();
    await expect.poll(async () => (await now(page)).stage).not.toBe(before);
  }
  await expect(page.locator('.ask')).toHaveText((await now(page)).q!.text);
  return now(page);
}

test('a resposta certa não aparece em lugar nenhum antes de confirmar', async ({ page, url }) => {
  const g = await ask(page, url, 'classico', 3, { time: 0 });
  await page.waitForTimeout(400);
  // Fora o texto, as quatro são iguais por dentro: nenhuma classe, atributo ou estilo denuncia a certa.
  const skin = await page.locator('.options button').evaluateAll((all) => all.map((b) => { const c = b.cloneNode(true) as HTMLElement; c.querySelector('span')!.textContent = ''; c.querySelector('i')!.textContent = ''; c.removeAttribute('style'); return c.outerHTML; }));
  expect(new Set(skin).size).toBe(1);
  await expect(page.locator('body')).not.toContainText(g.q!.why);
  // Marcar, trocar de ideia e desmarcar não respondem nada.
  const boxes = page.getByRole('radio');
  await boxes.nth(0).click();
  await boxes.nth(2).click();
  await expect(boxes.nth(0)).toHaveAttribute('aria-checked', 'false');
  await expect(say(page, 'Confirmar C')).toBeVisible();
  await boxes.nth(2).click();
  await expect(say(page, /^Confirmar/)).toHaveCount(0);
  expect((await now(page)).stage).toBe('pergunta');
  // Dois toques seguidos em Confirmar não pulam a tela da resposta.
  await boxes.nth(g.q!.right).click();
  const at = (await main(page).boundingBox())!;
  await page.mouse.dblclick(at.x + at.width / 2, at.y + at.height / 2);
  await page.waitForTimeout(500);
  expect((await now(page)).stage).toBe('resposta');
  await expect(page.locator('.result')).toContainText('Acertou');
  await expect(page.locator('.options .yes')).toContainText(g.q!.options[g.q!.right]!);
  await expect(page.locator('.why')).toHaveText(g.q!.why);
});

test('sem mostrar a resposta certa, o erro não entrega qual era', async ({ page, url }) => {
  const g = await ask(page, url, 'classico', 2, { reveal: false });
  await reply(page, g, missOf(g));
  await expect(page.locator('.result')).toContainText('Errou');
  await expect(page.locator('.options li')).toHaveCount(1);
  await expect(page.locator('.body')).not.toContainText(g.q!.options[g.q!.right]!);
  await expect(page.locator('.why')).toHaveCount(0);
});

test('recarregar no meio volta para a mesma pergunta, com o relógio andando', async ({ page, url }) => {
  await page.clock.install();
  const g = await ask(page, url, 'sobrevivencia', 3, { time: 30, lives: 2 });
  await page.clock.runFor(5000);
  await page.reload();
  await say(page, 'Continuar').click();
  await expect(page.locator('.ask')).toHaveText(g.q!.text);
  await expect(page.locator('.options button')).toContainText(g.q!.options);
  expect((await now(page)).q).toEqual(g.q);
  const left = async () => Number(await page.getByRole('timer').innerText());
  expect(await left()).toBeLessThanOrEqual(26);
  // App fechado até o tempo acabar: na volta, conta como erro uma vez só.
  await page.clock.runFor(60_000);
  await expect(page.locator('.result')).toContainText('Acabou o tempo');
  expect((await now(page)).lives[g.q!.by]).toBe(1);
});

test('tempo que acabou com o app fechado é percebido na volta', async ({ page, context, url }) => {
  const g = await ask(page, url, 'classico', 2, { time: 15 });
  await page.close();
  const later = await context.newPage();
  await later.clock.install({ time: Date.now() + 40_000 });
  await later.goto(url);
  await say(later, 'Continuar').click();
  await expect(later.locator('.result')).toContainText('Acabou o tempo');
  expect((await now(later)).tally[g.q!.by]).toMatchObject({ asked: 1, right: 0 });
});

test('ajudas: cada uma faz o que diz, gasta e some', async ({ page, url }) => {
  patience(90_000);
  const g = await ask(page, url, 'classico', 3, { time: 30, helpHalf: 1, helpFriend: 1, helpSwap: 1, helpDouble: 1, helpTime: 1, helpCat: 0 });
  const helps = page.getByRole('group', { name: 'Ajudas' });
  await expect(helps.getByRole('button')).toHaveCount(5);
  await checkLayout(page, 'cinco ajudas');
  await shot(page, 'cinco-ajudas');

  await helps.getByRole('button', { name: 'Mais 15 segundos' }).click();
  await expect.poll(async () => Number(await page.getByRole('timer').innerText())).toBeGreaterThan(30);

  await helps.getByRole('button', { name: 'Trocar a pergunta' }).click();
  await expect(page.locator('.ask')).not.toHaveText(g.q!.text);
  const swapped = await now(page);
  expect(swapped.q).toMatchObject({ level: g.q!.level, by: g.q!.by });

  await helps.getByRole('button', { name: 'Valer o dobro' }).click();
  await expect(page.locator('.worth')).toHaveText('Vale 20 (dobro)');

  await helps.getByRole('button', { name: 'Perguntar a alguém' }).click();
  // Ninguém pede ajuda a si mesmo.
  await expect(page.locator('.sheet .crowd button')).toHaveCount(2);
  await page.locator('.sheet .crowd button').first().click();
  await expect(page.locator('.heads-up')).toContainText('pode soprar');

  await helps.getByRole('button', { name: 'Tirar duas respostas erradas' }).click();
  await expect(page.locator('.options button:disabled')).toHaveCount(2);
  await expect(helps).toHaveCount(0);
  const cut = await now(page);
  expect(cut.q!.gone).not.toContain(cut.q!.right);
  await reply(page, cut, cut.q!.right);
  await expect(page.locator('.result')).toContainText('+20');
  // A pessoa seguinte tem as dela inteiras.
  await main(page).click();
  await expect(helps.getByRole('button')).toHaveCount(5);
});

test('escolher a categoria e recuperar uma vida', async ({ page, url }) => {
  await seed(page, { players: 2, perMode: { 'sabendo:sobrevivencia': { lives: 2, helpCat: 1, helpLife: 1, helpHalf: 0, helpSwap: 0, time: 0 } } });
  await openMatch(page, url, NAME, wayName('sobrevivencia'));
  await say(page, 'Escolher a categoria').click();
  await page.locator('.sheet').getByRole('button', { name: 'Futebol' }).click();
  await expect(page.locator('.on-turn')).toContainText('Futebol');
  await main(page).click();
  let g = await now(page);
  const me = g.q!.by;
  expect(g.q!.cat).toBe('futebol');
  await reply(page, g, missOf(g));
  await expect(page.locator('.result').getByRole('img')).toHaveAttribute('aria-label', /1/);
  for (let i = 0; i < 2; i++) {
    await main(page).click();
    await expect.poll(async () => (await now(page)).stage).not.toBe('resposta');
    g = await now(page);
    if (g.order[g.turn] === me) break;
    if (g.stage === 'vez') {
      await main(page).click();
      await expect.poll(async () => (await now(page)).stage).toBe('pergunta');
      g = await now(page);
    }
    await reply(page, g, g.q!.right);
  }
  expect((await now(page)).lives[me]).toBe(1);
  await say(page, 'Recuperar uma vida').first().click();
  expect((await now(page)).lives[me]).toBe(2);
});

test('Passa a Vez: passa até o limite, custa o combinado e não dá volta', async ({ page, url }) => {
  const g = await ask(page, url, 'passa', 4, { passes: 2, passCost: 2, passBonus: 5, time: 0 });
  await expect(say(page, /^Passar para/)).toContainText('Custa 2 pontos');
  await say(page, /^Passar para/).click();
  await expect(page.locator('.heads-up')).toContainText('Ainda dá para passar');
  await say(page, /^Passar para/).click();
  await expect(page.locator('.heads-up')).toContainText('Não dá mais para passar');
  await expect(say(page, /^Passar para/)).toHaveCount(0);
  const last = await now(page);
  expect(last.q).toMatchObject({ id: g.q!.id, options: g.q!.options });
  await expect(page.locator('.worth')).toHaveText('Vale 15');
  await reply(page, last, last.q!.right);
  const end = await now(page);
  expect([end.score[g.order[0]!], end.score[g.order[1]!], end.score[g.order[2]!], end.score[g.order[3]!]]).toEqual([-2, -2, 15, 0]);
});

test('Quiz em Equipes: montar os times e roubar a pergunta', async ({ page, url }) => {
  patience(90_000);
  await seed(page, { players: 5, perMode: { 'sabendo:equipes': { teams: 2, talk: 30, forming: 'manual', helpHalf: 0, helpSwap: 0, helpDouble: 0 } } });
  await openMatch(page, url, NAME, wayName('equipes'));
  const cards = page.locator('.teams li');
  await expect(cards).toHaveCount(2);
  await say(page, 'Mudar nome e cor: Saci').click();
  await page.locator('.sheet input').fill('iara');
  await expect(page.locator('.sheet .warn')).toBeVisible();
  await page.locator('.sheet input').fill('Os Sem Noção');
  await page.getByRole('radio', { name: 'rosa' }).click();
  await checkLayout(page, 'editar time');
  await shot(page, 'editar-time');
  await page.locator('.sheet .btn').last().click();
  await expect(cards.first()).toHaveClass(/p-rosa/);
  await say(page, 'Mudar Gabriel de time').click();
  await expect(cards.last()).toContainText('Gabriel');
  await say(page, 'Sortear de novo').click();
  await main(page).click();
  await main(page).click();

  const g = await now(page);
  expect(g.talking).toBe(true);
  await expect(page.locator('.quiz-clock')).toContainText('Conversem');
  await expect(page.locator('.bar h1')).toContainText('Os Sem Noção');
  await expect(page.locator('.bar h1')).toContainText('responde');
  const wrong = missOf(g);
  await reply(page, g, wrong);
  // Errou: o outro time recebe a mesma pergunta, sem a que já caiu e sem saber qual é a certa.
  await expect(page.locator('.heads-up').first()).toContainText('Iara tenta por metade');
  await expect(page.locator('.options button').nth(wrong)).toBeDisabled();
  await expect(page.locator('.options .yes')).toHaveCount(0);
  await page.waitForTimeout(450);
  await checkLayout(page, 'roubo');
  await shot(page, 'roubo');
  const steal = await now(page);
  expect(steal.q).toMatchObject({ id: g.q!.id, steal: true });
  await reply(page, steal, steal.q!.right);
  expect((await now(page)).score).toEqual({ time1: 0, time2: 5 });
  await page.locator('.scorebar').click();
  await expect(page.locator('.sheet .rank li').first()).toContainText('Iara');
});

test('Duelo: a roda monta a chave, e o confronto mostra quem está ganhando', async ({ page, url }) => {
  await seed(page, { players: 4, perMode: { 'sabendo:duelo': { pairing: 'manual', series: 3, time: 0 } } });
  await openMatch(page, url, NAME, wayName('duelo'));
  await expect(page.locator('.bar h1')).toHaveText('Semifinal');
  const pairs = async () => (await now(page)).bracket!.phases[0]!.map((f) => [f.a, f.b].sort().join());
  // Quem começa é sorteado, então a chave de saída varia; a troca precisa valer em qualquer uma.
  const before = await pairs();
  await page.locator('.seats').getByRole('button', { name: 'Lucas' }).click();
  await page.locator('.seats').getByRole('button', { name: 'Eduardo' }).click();
  const swap = (id: string) => ({ p1: 'p3', p3: 'p1' })[id] ?? id;
  expect(await pairs()).toEqual(before.map((x) => x.split(',').map(swap).sort().join()));
  await checkLayout(page, 'chave');
  await main(page).click();
  const g = await now(page);
  await reply(page, g, g.q!.right);
  await expect(page.locator('.versus-bar')).toHaveAttribute('aria-label', /1, .* 0$/);
  await expect(page.locator('.pips .yes')).toHaveCount(1);
});

test('Tudo ou Nada: a pergunta só aparece depois da aposta, e apostar tudo pesa', async ({ page, url }) => {
  await seed(page, { players: 2, motion: true, perMode: { 'sabendo:tudo': { rounds: 3, time: 0 } } });
  await openMatch(page, url, NAME, wayName('tudo'));
  const before = await now(page);
  expect(before.q).toBeNull();
  await expect(page.locator('.options')).toHaveCount(0);
  await say(page, 'Mais').click();
  await expect(page.getByRole('status', { name: 'Sua aposta' }).or(page.locator('output'))).toHaveText('20');
  await say(page, /^Tudo/).click();
  await expect(main(page)).toContainText('Arriscar tudo');
  await main(page).click();
  const g = await now(page);
  expect(g).toMatchObject({ stage: 'pergunta', bet: 100 });
  await reply(page, g, missOf(g));
  await expect(page.locator('.result')).toContainText('Perdeu tudo');
  await page.waitForTimeout(400);
  await shot(page, 'perdeu-tudo');
  expect((await now(page)).score[g.q!.by]).toBe(0);
});

test('Relâmpago: toque duplo não responde a pergunta seguinte, e o relógio não para', async ({ page, url }) => {
  await page.clock.install();
  await seed(page, { players: 2, perMode: { 'sabendo:relampago': { run: 30 } } });
  await openMatch(page, url, NAME, wayName('relampago'));
  await main(page).click();
  await page.clock.runFor(3200);
  await expect.poll(async () => (await now(page)).stage).toBe('pergunta');
  const g = await now(page);
  const end = g.clock!;
  await page.clock.runFor(400);
  const box = (await page.locator('.options button').nth(1).boundingBox())!;
  await page.mouse.dblclick(box.x + 90, box.y + box.height / 2);
  await expect.poll(async () => (await now(page)).tally[g.q!.by]!.asked).toBe(1);
  await page.clock.runFor(300);
  expect((await now(page)).tally[g.q!.by]!.asked).toBe(1);
  expect((await now(page)).clock).toEqual(end);
  await expect(page.locator('.ask')).not.toHaveText(g.q!.text);
});

test('as sete modalidades têm ficha própria, e cada uma guarda as suas regras', async ({ page, url }) => {
  patience(90_000);
  await seed(page, { players: 5 });
  await page.goto(url);
  await booklet(page, NAME).click();
  await expect(page.locator('.way b')).toHaveText(GAMES.sabendo.variants!.map((v) => v.name));
  // Na lista não há botão de jogar: escolhe-se a modalidade.
  await expect(page.locator('.foot')).toHaveCount(0);
  await checkLayout(page, 'modalidades');
  for (const v of GAMES.sabendo.variants!) {
    await page.locator('.way').filter({ hasText: v.tagline }).click();
    await expect(page.locator('.mode-head h1')).toHaveText(v.name);
    await expect(page.locator('.steps li').first()).toHaveText(v.steps[0]!);
    await checkLayout(page, `ficha ${v.id}`);
    await page.goBack();
    await expect(page.locator('.way')).toHaveCount(7);
  }

  await openSetup(page, url, NAME, wayName('classico'));
  await page.getByRole('button', { name: 'Mais regras' }).click();
  const labels = () => page.locator('.opt .lbl').allInnerTexts();
  expect(await labels()).toContain('Extra por rapidez');
  expect(await labels()).not.toContain('Vidas');
  expect(await labels()).not.toContain('Modalidade');
  await page.getByRole('radio', { name: 'Competitivo' }).click();

  // Trocar ali mesmo, sem voltar para a lista.
  await page.getByRole('button', { name: /Trocar modalidade/ }).click();
  await checkLayout(page, 'trocar modalidade');
  await page.locator('.sheet .way').filter({ hasText: 'Sobrevivência' }).click();
  await expect(page.locator('.bar h1')).toHaveText('Sobrevivência');
  await expect(page.locator('.presets [aria-checked="true"]')).toHaveText('Casual');
  await page.getByRole('button', { name: 'Mais regras' }).click();
  expect(await labels()).toContain('Vidas');
  expect(await labels()).not.toContain('Extra por rapidez');
  await page.getByRole('radio', { name: 'Rápido' }).click();
  const mine = (await stored<{ perMode: Record<string, object> }>(page, 'ajustes')).perMode;
  expect(mine['sabendo:classico']).toMatchObject({ rounds: 10, speed: true });
  expect(mine['sabendo:sobrevivencia']).toMatchObject({ lives: 1 });
  expect(mine.sabendo).toEqual({ mode: 'sobrevivencia' });

  // Joga, e no fim troca de modalidade com a mesma turma.
  await main(page).click();
  await playGame(page);
  await page.getByRole('button', { name: 'Trocar modalidade' }).click();
  await page.locator('.way').filter({ hasText: 'Quiz Clássico' }).click();
  await main(page).click();
  await expect(page.locator('.table-line')).toContainText('5 na roda');
  await expect(page.locator('.presets [aria-checked="true"]')).toHaveText('Competitivo');
  // O placar e o histórico separam as modalidades e mostram o aproveitamento.
  await page.goto(url);
  await page.locator('.tabs').getByRole('button', { name: 'Placar' }).click();
  await page.getByRole('radio', { name: 'Histórico' }).click();
  await expect(page.locator('.item').first()).toContainText('Tá Sabendo? Sobrevivência');
});

test('perguntas da turma: escrever, corrigir, levar para outro aparelho e jogar só com elas', async ({ page, url }) => {
  patience(90_000);
  await seed(page, { players: 2, perMode: { 'sabendo:classico': { rounds: 4, helpSwap: 0 } } });
  await openSetup(page, url, NAME, wayName('classico'));
  await page.getByRole('button', { name: /^Categorias/ }).click();
  await page.getByRole('button', { name: 'Escrever as suas' }).click();
  await expect(page.locator('.bar h1')).toHaveText('Perguntas da turma');
  await main(page).click();
  // Incompleta não entra, e diz o que falta.
  await main(page).click();
  await expect(page.getByRole('alert')).toHaveText('Escreva a pergunta.');
  await page.getByLabel('Pergunta', { exact: true }).fill('Quem dormiu no churrasco de 2019?');
  await page.getByLabel('Resposta certa').fill('Tio Beto');
  await page.getByLabel('Resposta errada 1').fill('Vó Lurdes');
  await page.getByLabel('Resposta errada 2').fill('tio beto');
  await page.getByLabel('Resposta errada 3').fill('O cachorro');
  await page.getByLabel('Nome da categoria nova').fill('Família');
  await main(page).click();
  await expect(page.getByRole('alert')).toHaveText('Há duas respostas iguais.');
  await page.getByLabel('Resposta errada 2').fill('Todo mundo');
  await page.getByRole('radio', { name: 'Fácil' }).click();
  await checkLayout(page, 'editor de pergunta');
  await main(page).click();
  // Pronto para a próxima: campos vazios, mesma categoria.
  await expect(page.getByLabel('Pergunta', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Categoria')).toHaveValue('own-familia');
  await page.goBack();
  await page.getByRole('button', { name: /^Editar: Quem dormiu/ }).click();
  await page.getByLabel('Explicação, se quiser').fill('Dormiu sentado.');
  await main(page).click();
  await expect(page.locator('.item')).toHaveCount(1);
  await expect(page.locator('.item')).toContainText('Tio Beto. Fácil');

  // Lista colada: entram as boas, repetida e torta ficam de fora.
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  const lines = Array.from({ length: 9 }, (_, i) => `Pergunta de casa ${i + 1}?; Certa; Errada; Outra; Mais uma; família; fácil`);
  await page.getByLabel('Lista de perguntas').fill([...lines, 'Quem dormiu no churrasco de 2019?;a;b;c;d;Família;fácil', 'faltou;coisa'].join('\n'));
  await page.getByRole('button', { name: 'Importar a lista' }).click();
  await expect(page.locator('.toast').last()).toContainText('9 perguntas entraram; uma já estava aqui, uma veio incompleta.');
  await expect(page.locator('.item')).toHaveCount(10);
  // Mesmo nome em minúsculas cai na categoria que já existia.
  await expect(page.locator('.section h2')).toHaveCount(1);
  await checkLayout(page, 'lista de perguntas');
  await shot(page, 'perguntas-da-turma');

  await page.evaluate(() => Object.defineProperty(window, 'matchMedia', { value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) }));
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar' }).click();
  const path = await (await download).path();
  expect(JSON.parse(readFileSync(path, 'utf8')).perguntas).toHaveLength(10);
  await page.getByRole('button', { name: /^Apagar: Quem dormiu/ }).click();
  await page.locator('.sheet').getByRole('button', { name: 'Apagar' }).click();
  await expect(page.locator('.item')).toHaveCount(9);
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  await page.getByTestId('importar-perguntas').setInputFiles(path);
  await expect(page.locator('.item')).toHaveCount(10);

  // De volta à preparação: só a categoria da turma.
  await page.goBack();
  await page.getByRole('button', { name: /^Categorias/ }).click();
  await page.getByRole('button', { name: 'Limpar' }).click();
  await expect(page.locator('.sheet .btn').last()).toBeDisabled();
  await page.getByRole('group', { name: 'Da turma' }).getByRole('button', { name: /^Família/ }).click();
  await page.locator('.sheet .btn').last().click();
  await expect(page.getByRole('button', { name: /^Categorias/ })).toContainText('Família');
  await main(page).click();
  const end = (await playGame(page)) as SabendoState;
  expect(end.used.length).toBe(8);
  for (const id of end.used) expect(id).toMatch(/^t-/);
});
