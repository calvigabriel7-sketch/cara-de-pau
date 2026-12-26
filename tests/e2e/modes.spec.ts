import { mkdirSync } from 'node:fs';
import type { MatchOptions, ModeId } from '../../src/engine/types';
import { MODES } from '../../src/engine/modes';
import { expect, match, openMatch, playThrough, seed, stored, test } from './kit';

/** Fotos de cada etapa, para revisão visual (não são comparadas automaticamente). */
const SHOTS = 'test-results/etapas';
mkdirSync(SHOTS, { recursive: true });

interface Case { mode: ModeId; players: number; size: [number, number]; theme?: 'noite' | 'sol'; options?: Partial<MatchOptions>; shared?: Partial<MatchOptions>; tag?: string; guess?: boolean }

const SMALL: [number, number] = [320, 568];
const COMMON: [number, number] = [360, 640];
const TALL: [number, number] = [393, 852];

const CASES: Case[] = [
  { mode: 'classico', players: 3, size: SMALL },
  { mode: 'classico', players: 9, size: SMALL, options: { impostors: 3 }, tag: 'tres-de-uma-vez' },
  { mode: 'classico', players: 24, size: SMALL, options: { impostors: 11 }, theme: 'sol', tag: 'onze-impostores' },
  { mode: 'pergunta', players: 9, size: COMMON, options: { impostors: 3, format: 'eliminacao' }, tag: 'um-por-rodada' },
  { mode: 'pergunta', players: 7, size: SMALL, options: { impostors: 2, format: 'eliminacao', answerMode: 'responsavel' }, theme: 'sol', tag: 'rodadas-em-voz-alta' },
  { mode: 'desenho', players: 7, size: COMMON, options: { impostors: 2, format: 'eliminacao', laps: 1 }, tag: 'um-por-rodada' },
  { mode: 'sabedemais', players: 9, size: COMMON, options: { impostors: 3 }, shared: { voting: 'digital' }, tag: 'tres-em-segredo' },
  { mode: 'historia', players: 7, size: SMALL, options: { impostors: 2 }, shared: { voting: 'verbal' }, theme: 'sol', tag: 'so-marcar' },
  { mode: 'pista', players: 5, size: COMMON, shared: { voting: 'digital' } },
  { mode: 'invisivel', players: 6, size: TALL, theme: 'sol' },
  { mode: 'misturadas', players: 7, size: COMMON, options: { finalGuess: true }, guess: true },
  { mode: 'pergunta', players: 5, size: SMALL },
  { mode: 'pergunta', players: 4, size: COMMON, options: { answerMode: 'responsavel' }, theme: 'sol', tag: 'em-voz-alta' },
  { mode: 'local', players: 5, size: COMMON, options: { placeRoles: true } },
  { mode: 'sabedemais', players: 5, size: SMALL, theme: 'sol' },
  { mode: 'mimica', players: 4, size: COMMON, options: { mimicVariant: 'diferente', guided: true, turnTimer: 10 } },
  { mode: 'desenho', players: 4, size: SMALL, options: { laps: 1 } },
  { mode: 'desenho', players: 3, size: TALL, options: { laps: 2, strokeLimit: 1, turnTimer: 0 }, theme: 'sol', tag: 'livre', guess: true },
  { mode: 'historia', players: 5, size: COMMON },
  { mode: 'misterioso', players: 6, size: SMALL, options: { scenarios: ['nenhum'] }, shared: { voting: 'digital' }, tag: 'nenhum' },
  { mode: 'misterioso', players: 5, size: COMMON, options: { scenarios: ['todos'] }, tag: 'todos' },
  { mode: 'misterioso', players: 7, size: COMMON, options: { scenarios: ['dois'], multiAccuse: true }, theme: 'sol', tag: 'dois' },
  { mode: 'faccoes', players: 6, size: SMALL },
  { mode: 'caos', players: 5, size: COMMON, options: { chaosIntensity: 'caotica' } },
  { mode: 'caos', players: 5, size: SMALL, options: { chaosIntensity: 'moderada' }, theme: 'sol', tag: 'outra' },
  { mode: 'roleta', players: 5, size: COMMON },
];

for (const c of CASES) {
  test(`${MODES[c.mode].name}${c.tag ? ` (${c.tag})` : ''}: partida inteira com ${c.players} pessoas em ${c.size.join('x')}`, async ({ page, url }) => {
    await page.setViewportSize({ width: c.size[0], height: c.size[1] });
    await seed(page, { players: c.players, shared: c.shared, theme: c.theme, perMode: { [c.mode]: c.options ?? {} } });
    await openMatch(page, url, MODES[c.mode].name);
    if (c.mode === 'roleta') await expect(page.locator('.brief')).toBeVisible();
    let n = 0;
    const end = await playThrough(page, {
      guess: c.guess,
      accuse: c.mode !== 'misterioso' ? undefined : (m) =>
        m.scenario === 'nenhum' ? ['#nenhum'] : m.scenario === 'todos' ? ['#todos'] : m.seats.filter((s) => s.role === 'impostor').map((s) => s.player.id),
      onStage: async (m) => {
        await expect(page.locator('.toast')).toHaveCount(0);
        await page.screenshot({ path: `${SHOTS}/${c.mode}${c.tag ? `-${c.tag}` : ''}-${String(n++).padStart(2, '0')}-${m.stage}.png` });
      },
    });

    expect(end.outcome).not.toBeNull();
    await expect(page.locator('.final h2')).toHaveText(end.outcome!.title);
    await expect(page.locator('.truth').first()).toContainText(end.content.truth);
    for (const s of end.seats) await expect(page.locator('.roll')).toContainText(s.player.name);
    const altGiven = end.base !== 'faccoes' && end.content.alt !== '' && end.seats.some((s) => s.item === end.content.alt);
    await expect(page.getByText(/^A (palavra diferente|outra pergunta|outra premissa|outra ação|pista da maioria) era$/)).toHaveCount(altGiven ? 1 : 0);
    if (c.guess) expect(end.outcome!.winner).toBe('impostores');
    if (c.options?.scenarios?.includes('dois')) expect(end.outcome!.winner).toBe('grupo');

    // Pontos gravados uma vez, e só uma.
    const records = await stored<{ session: { matches: number; points: Record<string, { points: number }> }; history: unknown[] }>(page, 'historico');
    expect(records.session.matches).toBe(1);
    expect(records.history).toHaveLength(1);
    for (const s of end.seats) expect(records.session.points[s.player.id]!.points).toBe(end.outcome!.points[s.player.id] ?? 0);

    // Jogar de novo mantém todo mundo e já sorteia outra coisa.
    await page.getByRole('button', { name: 'Jogar novamente' }).click();
    await expect.poll(async () => (await match(page))!.id).not.toBe(end.id);
    const next = (await match(page))!;
    expect(next.seats.map((s) => s.player.name)).toEqual(end.seats.map((s) => s.player.name));
    expect(next.content.id).not.toBe(end.content.id);
    expect(next.number).toBe(2);
    if (c.mode === 'roleta') expect(next.modeId).not.toBe(end.modeId);
  });
}
