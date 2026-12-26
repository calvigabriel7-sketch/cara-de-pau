import type { Match } from '../../src/engine/types';
import { make } from '../unit/helpers';
import { checkLayout, expect, foot, inject, main, match, openMatch, openSetup, playThrough, resume, revealAll, seed, setHidden, stored, patience, test } from './kit';

const bad = (m: Match) => m.seats.filter((s) => s.role !== 'comum' && s.alive).map((s) => s.player.id);
const good = (m: Match) => m.seats.filter((s) => s.role === 'comum' && s.alive).map((s) => s.player.id);

test('voto secreto empatado abre desempate só entre os empatados', async ({ page, url }) => {
  await seed(page, { players: 4 });
  await inject(page, make('classico', 4, { voting: 'digital', format: 'unica' }, 3).match);
  await page.goto(url);
  await resume(page);
  await main(page).click();
  await revealAll(page);
  await page.getByRole('button', { name: 'Votar', exact: true }).click();
  const vote = async (name: string) => {
    await main(page).click();
    await page.locator('.crowd button').filter({ hasText: new RegExp(`^${name}$`) }).click();
    await main(page).click();
  };
  // 2 a 2 entre as duas primeiras pessoas.
  for (const who of ['Pessoa 1', 'Pessoa 0', 'Pessoa 0', 'Pessoa 1']) await vote(who);
  await expect(page.getByRole('heading', { name: 'Empate' })).toBeVisible();
  await expect(page.locator('.tally li')).toHaveCount(2);
  await main(page).click();
  await expect(page.getByRole('heading', { name: 'Desempate' })).toBeVisible();
  await main(page).click();
  await expect(page.locator('.crowd button')).toHaveCount(1); // quem vota não aparece para si
  await page.locator('.crowd button').click();
  await main(page).click();
  expect((await match(page))!.vote!.candidates).toEqual(['p0', 'p1']);
  await playThrough(page);
});

test('voto secreto não sobra na tela ao sair do app no meio', async ({ page, url }) => {
  await seed(page, { players: 4 });
  await inject(page, make('classico', 4, { voting: 'digital' }, 3).match);
  await page.goto(url);
  await resume(page);
  await main(page).click();
  await revealAll(page);
  await page.getByRole('button', { name: 'Votar', exact: true }).click();
  await main(page).click();
  await page.locator('.crowd button').first().click();
  await setHidden(page, true);
  await expect(page.locator('.gate')).toBeVisible();
  await setHidden(page, false);
  await main(page).click();
  await expect(page.locator('.crowd [aria-checked="true"]')).toHaveCount(0);
  expect((await match(page))!.vote!.ballots).toEqual({});
});

test('eliminações sucessivas com dois impostores, até a última rodada', async ({ page, url }) => {
  await seed(page, { players: 9, perMode: { classico: { format: 'eliminacao', impostors: 2, timer: 0 } }, shared: { timer: 0 } });
  await openMatch(page, url, 'Impostor Clássico');
  let votes = 0;
  const end = await playThrough(page, { accuse: (m) => (votes++ === 0 ? [good(m)[0]!] : [bad(m)[0]!]) });
  expect(end.round).toBe(3);
  expect(end.outcome!.winner).toBe('grupo');
  expect(end.log.map((l) => l.outs.map((id) => end.seats.find((s) => s.player.id === id)!.role))).toEqual([['comum'], ['impostor'], ['impostor']]);
  await expect(page.locator('.facts')).toContainText('A primeira pessoa a sair foi');
});

test('impostor vence ao empatar em número, e "sem acordo" duas vezes não trava', async ({ page, url }) => {
  await seed(page, { players: 4, perMode: { classico: { format: 'eliminacao' } }, shared: { timer: 0 } });
  await openMatch(page, url, 'Impostor Clássico');
  let n = 0;
  const end = await playThrough(page, { accuse: (m) => (n++ < 2 ? [] : [good(m)[0]!]) });
  expect(end.outcome!.winner).toBe('impostores');
  expect(end.log.slice(0, 2).every((l) => l.tally!.tie)).toBe(true);
});

test('papel de quem sai fica oculto quando a regra pede', async ({ page, url }) => {
  await seed(page, { players: 6, perMode: { classico: { format: 'eliminacao', revealRoles: false } }, shared: { timer: 0 } });
  await openMatch(page, url, 'Impostor Clássico');
  let checked = false;
  await playThrough(page, {
    accuse: (m) => [(m.round === 1 ? good(m) : bad(m))[0]!],
    onStage: async (m) => {
      if (m.stage !== 'apuracao' || checked) return;
      checked = true;
      await expect(page.locator('.stamp')).toHaveCount(0);
      await expect(page.getByText('O papel só aparece no fim.')).toBeVisible();
    },
  });
  expect(checked).toBe(true);
});

test('Local Secreto: acusação direta aceita e recusada pela roda', async ({ page, url }) => {
  await seed(page, { players: 5 });
  await openMatch(page, url, 'Local Secreto');
  await main(page).click();
  await revealAll(page);
  const m = (await match(page))!;
  const name = (id: string) => m.seats.find((s) => s.player.id === id)!.player.name;
  const [impostor] = bad(m);
  const [a, b] = good(m);
  const accuse = async (by: string, target: string, agree: string) => {
    await page.getByRole('button', { name: 'Acusar', exact: true }).click();
    await page.locator('.sheet .crowd button').filter({ hasText: new RegExp(`^${name(by)}$`) }).click();
    await page.locator('.sheet .crowd button').filter({ hasText: new RegExp(`^${name(target)}$`) }).click();
    await page.getByRole('button', { name: agree }).click();
  };
  await accuse(a!, b!, 'Não deu maioria');
  expect((await match(page))!.stage).toBe('turnos');
  // Quem já acusou some da lista de acusadores.
  await page.getByRole('button', { name: 'Acusar', exact: true }).click();
  await expect(page.locator('.sheet .crowd button').filter({ hasText: new RegExp(`^${name(a!)}$`) })).toHaveCount(0);
  await page.getByRole('button', { name: 'Fechar' }).click();
  await accuse(b!, impostor!, 'A maioria concorda');
  await expect(page.locator('.stamp')).toHaveText('Impostor');
  const end = await playThrough(page);
  expect(end.outcome!.winner).toBe('grupo');
});

test('desenho: limite de traços, desfazer só o próprio e nada some ao reabrir', async ({ page, url }) => {
  await seed(page, { players: 3 });
  await inject(page, make('desenho', 3, { strokeLimit: 2, turnTimer: 0, laps: 1 }, 5).match);
  await page.goto(url);
  await resume(page);
  await main(page).click();
  await revealAll(page);
  const count = async () => (await match(page))!.strokes.length;
  const stroke = async (y: number) => {
    const r = (await page.locator('.easel canvas').boundingBox())!;
    await page.mouse.move(r.x + 30, r.y + y);
    await page.mouse.down();
    await page.mouse.move(r.x + 180, r.y + y + 20, { steps: 5 });
    await page.mouse.up();
  };
  await main(page).click();
  await expect(main(page)).toBeDisabled();
  await stroke(40);
  await stroke(80);
  await expect(page.getByText('Acabaram os traços')).toBeVisible();
  await stroke(120);
  expect(await count()).toBe(2);
  await main(page).click();

  await main(page).click();
  const undo = page.getByRole('button', { name: 'Desfazer meu último traço' });
  await expect(undo).toBeDisabled(); // os da pessoa anterior estão protegidos
  await stroke(160);
  await undo.click();
  expect(await count()).toBe(2);
  await expect(undo).toBeDisabled();
  await stroke(160);

  await page.reload();
  await resume(page);
  expect(await count()).toBe(3);
  await main(page).click();
  await expect(page.getByText('1 traço', { exact: true })).toBeVisible();
  // O desenho está mesmo pintado na tela, não só guardado.
  const dark = await page.locator('.easel canvas').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i]! < 60) n++;
    return n;
  });
  expect(dark).toBeGreaterThan(500);

  const end = await playThrough(page);
  expect(end.stage).toBe('resultado');
  const download = page.waitForEvent('download');
  await page.evaluate(() => Object.defineProperty(window, 'matchMedia', { value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) }));
  await page.getByRole('button', { name: 'Salvar imagem' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^desenho-.+\.png$/);
  await file.saveAs('test-results/etapas/desenho-exportado.png');
});

test('relógio segue o horário real, pausa e ganha tempo', async ({ page, url }) => {
  await page.clock.install();
  await seed(page, { players: 4 });
  const m = make('classico', 4, { timer: 60 }, 3).match;
  await inject(page, { ...m, stage: 'discussao', revealIndex: 4, clock: { total: 60, endsAt: null, left: 60_000 } as Match['clock'] });
  await page.goto(url);
  await resume(page);
  const time = page.locator('.clock .time');
  await expect(time).toHaveText('1:00');
  await page.getByRole('button', { name: 'Iniciar o tempo' }).click();
  // Pula 25 s de uma vez, como faria um aparelho com a tela apagada.
  await page.clock.fastForward(25_000);
  await expect(time).toHaveText('0:35');
  await page.getByRole('button', { name: 'Pausar' }).click();
  await page.clock.fastForward(30_000);
  await expect(time).toHaveText('0:35');
  await page.getByRole('button', { name: 'Mais 30 segundos' }).click();
  await expect(time).toHaveText('1:05');
  await page.clock.fastForward(70_000);
  await expect(page.getByText('Acabou o tempo. Hora de votar.')).toBeVisible();
});

test('reabrir o app em cada etapa continua de onde parou', async ({ page, url }) => {
  await seed(page, { players: 4, shared: { voting: 'digital' }, perMode: { pista: { guided: true, finalGuess: true } } });
  await openMatch(page, url, 'Impostor com Pista');
  const stages: string[] = [];
  await playThrough(page, {
    onStage: async (m) => {
      stages.push(m.stage);
      if (m.stage === 'resultado') return;
      await page.reload();
      expect((await match(page))!.stage).toBe(m.stage);
      await resume(page);
      await page.waitForTimeout(200);
      if (m.stage === 'apuracao') await expect(main(page)).toBeEnabled();
    },
  });
  expect(stages).toEqual(['regras', 'revelacao', 'turnos', 'discussao', 'votacao', 'apuracao', 'chance', 'resultado']);
});

test('pausar guarda, encerrar descarta e não conta ponto', async ({ page, url }) => {
  await seed(page, { players: 4 });
  await openMatch(page, url, 'Impostor Invisível');
  await page.getByRole('button', { name: 'Encerrar a partida' }).click();
  await page.getByRole('button', { name: 'Pausar e ir ao início' }).click();
  await expect(page.getByText('Partida aberta')).toBeVisible();
  // Começar outra com uma aberta pede confirmação.
  await openSetup(page, url, 'Duvido!');
  await main(page).click();
  await expect(page.getByRole('heading', { name: 'Largar a partida aberta?' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(await match(page)).not.toBeNull();
  await page.goto(url);
  await resume(page);
  await page.getByRole('button', { name: 'Encerrar a partida' }).click();
  await page.locator('.sheet').getByRole('button', { name: 'Encerrar a partida' }).click();
  await expect(page.getByText('Partida aberta')).toHaveCount(0);
  expect(await match(page)).toBeNull();
  expect((await stored<{ session: unknown }>(page, 'historico')).session).toBeNull();
  // A partida rápida volta ao último modo com um toque.
  await page.getByRole('button', { name: /Partida rápida/ }).click();
  await expect(page.locator('.brief h2')).toHaveText('Impostor Invisível');
});

test('grupo de 24 pessoas cabe em todas as etapas', async ({ page, url }) => {
  patience(90_000);
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(page, { players: 24, shared: { timer: 0, shuffleOrder: true }, perMode: { classico: { format: 'unica' } } });
  await openMatch(page, url, 'Impostor Clássico');
  const m = (await match(page))!;
  expect(bad(m).length).toBeGreaterThanOrEqual(3);
  await playThrough(page, { onStage: async (x) => void (await page.screenshot({ path: `test-results/etapas/grande-${x.stage}.png` })) });
  await expect(page.locator('.roll li')).toHaveCount(24);
});

test('placar soma, zera, e o troféu mostra as estatísticas', async ({ page, url }) => {
  await seed(page, { players: 3, shared: { timer: 0 } });
  await openMatch(page, url, 'Impostor Clássico');
  await playThrough(page);
  await page.getByRole('button', { name: 'Placar' }).click();
  await expect(page.locator('.rank li')).toHaveCount(3);
  await checkLayout(page, 'placar/sessão');
  await page.getByRole('radio', { name: 'Geral' }).click();
  await expect(page.locator('.trophies')).toContainText('Mais descoberto');
  await checkLayout(page, 'placar/geral');
  await page.screenshot({ path: 'test-results/etapas/placar-geral.png' });
  await page.getByRole('radio', { name: 'Histórico' }).click();
  await expect(page.locator('.item')).toHaveCount(1);
  await page.getByRole('radio', { name: 'Sessão' }).click();
  await page.getByRole('button', { name: 'Zerar e começar outra' }).click();
  await page.locator('.sheet').getByRole('button', { name: 'Zerar' }).click();
  await expect(page.getByText('O placar começa sozinho')).toBeVisible();
  const r = await stored<{ session: unknown; stats: object }>(page, 'historico');
  expect(r.session).toBeNull();
  expect(Object.keys(r.stats)).toHaveLength(3);
  expect(await foot(page).count()).toBe(0);
});
