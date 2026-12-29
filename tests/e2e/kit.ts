import { test as base, expect, type Page } from '@playwright/test';
import { MODE_IDS } from '../../src/engine/modes';
import type { Match, MatchOptions, ModeId, Player, Seat } from '../../src/engine/types';
import type { GameId, PlayId } from '../../src/games/types';
import { Site } from './server';

/** Prazo para partidas compridas. No GitHub, que é mais lento, dobra. */
export const patience = (ms: number) => test.setTimeout(process.env.CI ? ms * 2 : ms);

export const NAMES = ['Gabriel', 'Lucas', 'Pedro', 'Eduardo', 'João', 'Maria Fernanda', 'Bia', 'Zeca', 'Lívia', 'Tati', 'Nando', 'Duda', 'Rafa', 'Léo', 'Cris', 'Malu', 'Beto', 'Nina', 'Ivo', 'Gil', 'Rosa', 'Tom', 'Vera', 'Caio'];

/** Cada teste ganha o próprio servidor e falha se a página registrar qualquer erro. */
export const test = base.extend<{ site: Site; url: string; errors: string[] }>({
  site: async ({}, use) => {
    const site = new Site();
    await use(site);
    await site.stop().catch(() => {});
  },
  url: async ({ site }, use) => use(await site.start()),
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    // O Safari avisa que ignora este atributo do Chrome; não é defeito.
    page.on('console', (m) => !m.text().includes('"interactive-widget" not recognized') && ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(`exceção: ${e.message}`));
    await use(errors);
    expect(errors, 'erros no console').toEqual([]);
  }, { auto: true }],
});
export { expect };

export const makePlayers = (n: number): Player[] => NAMES.slice(0, n).map((name, i) => ({ id: `p${i}`, name, avatar: i }));

interface Seed {
  players?: number;
  /** Escolhas repetidas em todos os modos de impostor. */
  shared?: Partial<MatchOptions>;
  perMode?: Partial<Record<ModeId, Partial<MatchOptions>> & Record<GameId | `${GameId}:${string}`, object>>;
  theme?: 'noite' | 'sol';
  lastMode?: PlayId;
  motion?: boolean;
  categories?: string[];
}

/** Prepara o aparelho com um grupo e configurações, como se já tivesse sido usado. */
export async function seed(page: Page, s: Seed) {
  const players = makePlayers(s.players ?? 5);
  const perMode = { ...s.perMode, ...Object.fromEntries(MODE_IDS.map((id) => [id, { ...s.shared, ...s.perMode?.[id] }])) };
  await page.addInitScript(([turma, ajustes]) => {
    if (localStorage.getItem('cdp:turma')) return;
    localStorage.setItem('cdp:turma', turma!);
    localStorage.setItem('cdp:ajustes', ajustes!);
  }, [
    JSON.stringify({ state: { players, groups: [], known: players }, version: 1 }),
    JSON.stringify({ state: { theme: s.theme ?? 'noite', sound: false, motion: s.motion ?? false, perMode, ...(s.lastMode ? { lastMode: s.lastMode } : {}), ...(s.categories ? { categories: s.categories } : {}) }, version: 3 }),
  ]);
}

export const stored = <T,>(page: Page, name: string): Promise<T> => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.state, `cdp:${name}`) as Promise<T>;
export const match = async (page: Page) => (await stored<{ match: Match | null }>(page, 'partida'))?.match ?? null;
export const foot = (page: Page) => page.locator('.screen:not(:has(.screen)) > .foot .btn');
/** Botão principal do rodapé. */
export const main = (page: Page) => foot(page).first();

/** Espera a entrada da tela acabar: medir no meio do deslize acusa corte que ninguém vê. */
async function settled(page: Page) {
  const places = () => page.evaluate(() => [...document.querySelectorAll('button, h1, h2, p')].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)}`; }).join(' '));
  let last = await places();
  for (let i = 0, still = 0; i < 40 && still < 2; i++) {
    await page.waitForTimeout(50);
    const next = await places();
    still = next === last ? still + 1 : 0;
    last = next;
  }
}

/** Nada para fora da tela, nada cortado, botões com tamanho de dedo. */
export async function checkLayout(page: Page, where: string) {
  await settled(page);
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    const W = innerWidth, H = innerHeight;
    if (document.documentElement.scrollWidth > W) out.push(`página mais larga que a tela (${document.documentElement.scrollWidth} > ${W})`);
    const name = (e: Element) => `${e.getAttribute('class') || e.tagName} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30)}"`;
    const top = [...document.querySelectorAll('.sheet')].at(-1) ?? document;
    for (const e of top.querySelectorAll('button, input, textarea, h1, h2, p, .big-q')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (e.closest('.rail ul, .presets, .emoji-log, .confetti')) continue;
      if (r.left < -1 || r.right > W + 1) out.push(`fora da largura: ${name(e)} ${Math.round(r.left)}–${Math.round(r.right)}`);
      if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible' && getComputedStyle(e).display !== 'inline') out.push(`texto vazando: ${name(e)}`);
      if (e.matches('button') && !e.closest('.emoji-grid') && r.height < 40) out.push(`botão baixo (${Math.round(r.height)}px): ${name(e)}`);
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const pane = e.closest('.emoji-grid, .body, .in')?.getBoundingClientRect();
      if (e.matches('button:not(:disabled)') && cx > 0 && cx < W && cy > 0 && cy < H && (!pane || (cy > pane.top && cy < pane.bottom)) && !document.querySelector('.toast')) {
        const hit = document.elementFromPoint(cx, cy);
        if (hit && !e.contains(hit) && !hit.closest('.shade')) out.push(`botão coberto por ${name(hit)}: ${name(e)}`);
      }
      if (e.closest('.foot') && H > 460 && (r.bottom > H + 1 || r.top < 0)) out.push(`rodapé fora da tela: ${name(e)}`);
    }
    // Texto ou rosto por cima de outro texto.
    const parts = [...top.querySelectorAll('.body h2, .body p, .body .face, .body .big-clock .num, .body .counter b, .sheet p, .sheet h2')].filter((e) => !e.closest('.folheto, .badge, .shade, .faces'));
    const boxes = parts.map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ r }) => r.width > 0 && r.height > 0);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
      if (a.e.contains(b.e) || b.e.contains(a.e)) return;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 0 && h > 0 && w * h > 0.2 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) out.push(`um por cima do outro: ${name(a.e)} e ${name(b.e)}`);
    }));
    const sheet = document.querySelector('.sheet')?.getBoundingClientRect();
    if (sheet && (sheet.top < 0 || sheet.bottom > H + 1)) out.push(`folha fora da tela (${Math.round(sheet.top)}–${Math.round(sheet.bottom)} de ${H})`);
    const fit = document.querySelector('.body.fit');
    if (fit && fit.scrollHeight > fit.clientHeight + 2) out.push(`tela fixa com conteúdo cortado (${fit.scrollHeight} > ${fit.clientHeight})`);
    // Rodapé por cima do conteúdo ou vice-versa.
    const body = document.querySelector('.body')?.getBoundingClientRect(), f = document.querySelector('.foot')?.getBoundingClientRect();
    if (body && f && H > 460 && body.bottom > f.top + 1) out.push('rodapé sobreposto ao conteúdo');
    return out;
  });
  expect(problems, `layout em ${where}`).toEqual([]);
}

/** O que denuncia o jogador: o papel, para quem sabe que mente, ou o conteúdo recebido. */
export const headline = (s: Seat) => s.secret.role ?? s.secret.main;

/** Segura o folheto, lê o que aparece e solta. */
export async function peek(page: Page, whileOpen?: () => Promise<void>): Promise<string> {
  const card = page.locator('.hold');
  await page.waitForTimeout(520);
  const r = (await card.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await expect(card).toHaveClass(/open/);
  const text = await page.locator('.page-in').innerText();
  // Segredo inteiro à vista: nada cortado, nenhuma palavra partida no meio.
  const cut = await page.evaluate(() => {
    const box = document.querySelector<HTMLElement>('.page-in')!;
    const last = box.lastElementChild as HTMLElement, limit = box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom);
    const out = last.offsetTop + last.offsetHeight > limit + 1 || box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1 ? [`folheto cortado (${box.scrollWidth}x${box.scrollHeight} em ${box.clientWidth}x${box.clientHeight})`] : [];
    for (const p of box.querySelectorAll('p')) {
      const node = p.firstChild as Text | null, range = document.createRange();
      for (const w of node?.data.matchAll(/[^\s-]+-?/g) ?? []) {
        range.setStart(node!, w.index);
        range.setEnd(node!, w.index + w[0].length);
        if (range.getClientRects().length > 1) out.push(`palavra partida: ${w[0]}`);
      }
    }
    return out;
  });
  expect(cut, text).toEqual([]);
  await page.waitForTimeout(320);
  await whileOpen?.();
  await page.mouse.up();
  await expect(card).not.toHaveClass(/open/);
  await expect(page.locator('.page-in')).toBeEmpty();
  return text;
}

export interface Plan {
  /** Quem a roda acusa em cada votação. Sem isso, acusa tantos impostores vivos quantos couberem. */
  accuse?: (m: Match) => string[];
  guess?: boolean;
  onStage?: (m: Match) => Promise<void>;
}

const hostile = ['impostor', 'infiltrado', 'blefador', 'sabichao'];
const defaultTarget = (m: Match) => {
  const bad = m.vote!.candidates.filter((id) => hostile.includes(m.seats.find((s) => s.player.id === id)!.role));
  return bad.length ? bad.slice(0, m.vote!.slots) : m.vote!.candidates.slice(0, 1);
};
const nameOf = (m: Match, id: string) => (id === '#nenhum' ? 'Não tem impostor' : id === '#todos' ? 'Todos são impostores' : m.seats.find((s) => s.player.id === id)!.player.name);

/** Soma na tela os votos que a roda diria: quase todos em cada alvo. */
async function countUp(page: Page, m: Match, targets: string[]) {
  for (const t of targets) {
    const row = page.locator('.count li').filter({ has: page.locator('b', { hasText: new RegExp(`^${nameOf(m, t)}$`) }) });
    const n = Math.max(1, Math.min(3, m.vote!.voters.length - 1));
    for (let i = 1; i <= n; i++) {
      await row.locator('.add').click();
      await expect(row.locator('.num')).toHaveText(String(i));
    }
  }
}

async function choose(page: Page, m: Match, ids: string[]) {
  for (const id of ids) await page.locator('.crowd button, .declare button').filter({ hasText: new RegExp(`^${nameOf(m, id)}$`) }).click();
}

/** Joga a partida aberta até o resultado, só pela interface, conferindo cada etapa. */
export async function playThrough(page: Page, plan: Plan = {}): Promise<Match> {
  const visited = new Set<string>();
  for (let guard = 0; guard < 400; guard++) {
    const m = (await match(page))!;
    if (!visited.has(m.stage)) {
      visited.add(m.stage);
      if (m.stage === 'apuracao') await expect(main(page)).toBeEnabled();
      await page.waitForTimeout(200);
      await checkLayout(page, `${m.modeId}/${m.stage}`);
      await plan.onStage?.(m);
    }
    if (m.stage === 'resultado') return m;
    await step(page, m, plan);
    await expect.poll(async () => JSON.stringify(await match(page)), { message: `a partida não andou em ${m.stage}` }).not.toBe(JSON.stringify(m));
  }
  throw new Error('A partida não terminou');
}

async function answer(page: Page, m: Match, i: number) {
  const kind = m.content.answerKind;
  if (kind === 'nota') await page.locator('.notes button').nth(i % 11).click();
  else if (kind === 'jogador') await page.locator('.choice button').nth(i % m.seats.length).click();
  else await page.locator('input.field').fill(kind === 'numero' ? String(10 + i) : `Resposta ${i + 1}`);
}

async function step(page: Page, m: Match, plan: Plan) {
  switch (m.stage) {
    case 'revelacao': {
      const seat = m.seats[m.revealIndex]!;
      await expect(page.locator('.cover .name')).toHaveText(seat.player.name);
      await expect(main(page)).toBeDisabled();
      const text = await peek(page);
      expect(text).toContain(seat.secret.main);
      expect(text).toContain(seat.secret.kicker);
      expect(text).toContain(seat.secret.role ?? '');
      if (m.content.kind === 'perguntas' && m.options.answerMode === 'individual') {
        await checkLayout(page, `${m.modeId}/resposta`);
        await answer(page, m, m.revealIndex);
      }
      return main(page).click();
    }
    case 'registro':
      for (let i = 0; i < m.seats.filter((s) => s.alive).length; i++) {
        await answer(page, m, i);
        await main(page).or(page.getByRole('button', { name: /Próxima|Ver o mural/ })).last().click();
      }
      return;
    case 'turnos': {
      const valendo = page.getByRole('button', { name: 'Valendo' });
      if (await valendo.isVisible()) return valendo.click();
      if (m.modifiers.includes('emoji')) {
        // Cada volta começa com a escolha vazia, mesmo para quem já jogou a anterior.
        await expect(page.locator('.emoji-out')).toBeEmpty();
        await page.locator('.emoji-grid button').nth(m.turn * 7).click();
        await page.locator('.emoji-grid button').nth(m.turn * 7 + 3).click();
      }
      return main(page).click();
    }
    case 'desenho': {
      if (await page.locator('.gate').isVisible()) {
        await expect(page.locator('.gate h2')).toHaveText(m.seats.find((s) => s.player.id === m.order[m.turn])!.player.name);
        await main(page).click();
        await expect(page.locator('.easel canvas')).toBeVisible();
      }
      const r = (await page.locator('.easel canvas').boundingBox())!;
      const at = (x: number, y: number): [number, number] => [r.x + r.width * x, r.y + r.height * y];
      const k = m.strokes.length;
      await page.mouse.move(...at(0.1 + (k % 5) * 0.12, 0.15));
      await page.mouse.down();
      await page.mouse.move(...at(0.25 + (k % 5) * 0.12, 0.5), { steps: 6 });
      await page.mouse.move(...at(0.1 + (k % 7) * 0.1, 0.8), { steps: 6 });
      await page.mouse.up();
      await expect.poll(async () => (await match(page))!.strokes.length).toBe(k + 1);
      return main(page).click();
    }
    case 'votacao': {
      const targets = (plan.accuse ?? defaultTarget)(m);
      const digital = m.options.voting === 'digital' || m.base === 'faccoes';
      if (m.options.voting === 'contagem' && !digital) {
        if (!targets.length) return page.getByRole('button', { name: 'Não houve acordo' }).click();
        await countUp(page, m, targets);
        return main(page).click();
      }
      if (!digital) {
        if (!targets.length) return page.getByRole('button', { name: 'Não houve acordo' }).click();
        await choose(page, m, targets);
        return main(page).click();
      }
      const voter = m.vote!.voters.find((id) => !(id in m.vote!.ballots))!;
      await expect(page.locator('.gate h2')).toHaveText(nameOf(m, voter));
      await main(page).click();
      const others = m.vote!.candidates.filter((id) => id !== voter);
      const pick = m.base === 'faccoes'
        ? others.filter((id) => m.seats.find((s) => s.player.id === id)!.role === m.seats.find((s) => s.player.id === voter)!.role)
        : targets.filter((t) => t !== voter).slice(0, m.vote!.limit);
      await expect(page.locator('.crowd button').filter({ hasText: new RegExp(`^${nameOf(m, voter)}$`) })).toHaveCount(0);
      await choose(page, m, pick.length ? pick : [others[0] ?? m.vote!.declarations[0]!]);
      return main(page).click();
    }
    case 'chance':
      await expect(page.locator('body')).not.toContainText(m.content.truth);
      await page.locator('input.field').fill('Meu palpite');
      await main(page).click();
      await expect(page.locator('.truth').last()).toContainText(m.content.truth);
      return page.getByRole('button', { name: plan.guess ? 'Acertou' : 'Errou', exact: true }).click();
    default:
      return main(page).click();
  }
}

/** Folheto de um jogo na tela inicial. */
export const booklet = (page: Page, name: string) => page.locator('.booklet').filter({ has: page.locator('h3', { hasText: new RegExp(`^${name.replace(/[?!()]/g, '\\$&')}$`) }) }).first();

/** Da capa até a preparação: escolhe o jogo, a modalidade quando há, lê a ficha e segue. */
export async function openSetup(page: Page, url: string, name: string, way?: string) {
  await page.goto(url);
  await booklet(page, name).click();
  await expect(page.locator('.mode-head h1')).toHaveText(name);
  if (way) {
    await page.locator('.way').filter({ has: page.locator('b', { hasText: new RegExp(`^${way}$`) }) }).click();
    await expect(page.locator('.mode-head h1')).toHaveText(way);
  }
  await main(page).click();
  await expect(page.locator('.bar h1')).toHaveText(way ?? name);
}

export async function openMatch(page: Page, url: string, name: string, way?: string) {
  await openSetup(page, url, name, way);
  await main(page).click();
}

/** Coloca no aparelho uma partida pronta, criada pelo motor, para testar situações específicas. */
export async function inject(page: Page, m: Match) {
  await page.addInitScript((data) => {
    if (!localStorage.getItem('cdp:partida')) localStorage.setItem('cdp:partida', data);
  }, JSON.stringify({ state: { match: m }, version: 3 }));
}
export const resume = (page: Page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();
/** Vê e passa o celular até a última pessoa. */
export async function revealAll(page: Page) {
  for (let m = await match(page); m?.stage === 'revelacao'; m = await match(page)) {
    await peek(page);
    await main(page).click();
    await expect.poll(async () => { const x = await match(page); return `${x?.stage}${x?.revealIndex}`; }).not.toBe(`${m.stage}${m.revealIndex}`);
  }
}
/** Simula a tela bloqueada ou a troca de aplicativo. */
export const setHidden = (page: Page, hidden: boolean) => page.evaluate((h) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
