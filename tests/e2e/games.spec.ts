import { mkdirSync } from 'node:fs';
import { GAMES } from '../../src/games/catalog';
import type { GameId } from '../../src/games/types';
import { game, playGame } from './games-kit';
import { expect, openMatch, seed, stored, patience, test } from './kit';

const SHOTS = 'test-results/etapas';
mkdirSync(SHOTS, { recursive: true });

const SMALL: [number, number] = [320, 568];
const COMMON: [number, number] = [360, 640];
const TALL: [number, number] = [393, 852];

interface Case { id: GameId; players: number; size: [number, number]; theme?: 'noite' | 'sol'; options?: object; tag?: string }

const CASES: Case[] = [
  { id: 'duvido', players: 4, size: COMMON },
  { id: 'duvido', players: 3, size: SMALL, theme: 'sol', options: { lives: 2, cap: 8, decide: 30, difficulty: 'facil' }, tag: 'vidas-e-limite' },
  { id: 'cidade', players: 7, size: COMMON },
  { id: 'cidade', players: 9, size: SMALL, theme: 'sol', options: { voting: 'digital', nightTime: 30, reveal: false, know: false }, tag: 'voto-secreto' },
  { id: 'cidade', players: 8, size: TALL, options: { narrator: 'pessoa', voting: 'verbal', calmFirst: false }, tag: 'com-narrador' },
  { id: 'eununca', players: 5, size: COMMON, options: { fingers: 3 } },
  { id: 'eununca', players: 12, size: SMALL, theme: 'sol', options: { style: 'pontos', rounds: 10 }, tag: 'pontos' },
  { id: 'verdade', players: 4, size: COMMON, options: { rounds: 1 } },
  { id: 'verdade', players: 3, size: SMALL, theme: 'sol', options: { rounds: 2, pick: 'sorteio', scoring: true, timer: 30, shuffleOrder: false }, tag: 'sorteio' },
  { id: 'provavel', players: 5, size: COMMON, options: { rounds: 5 } },
  { id: 'provavel', players: 6, size: SMALL, theme: 'sol', options: { rounds: 5, vote: 'secreta' }, tag: 'voto-secreto' },
  { id: 'escolha', players: 4, size: COMMON, options: { rounds: 5 } },
  { id: 'escolha', players: 10, size: SMALL, theme: 'sol', options: { rounds: 5, vote: 'mao' }, tag: 'maos' },
  { id: 'amigos', players: 4, size: COMMON },
  { id: 'amigos', players: 5, size: SMALL, theme: 'sol', options: { answers: 'voz' }, tag: 'voz' },
  { id: 'quemsou', players: 3, size: COMMON },
  { id: 'quemsou', players: 4, size: SMALL, theme: 'sol', options: { style: 'perguntas' }, tag: 'uma-por-pessoa' },
  { id: 'quemsou', players: 12, size: SMALL, options: { hold: 'parado', time: 30, skips: -1 }, tag: 'parado' },
  { id: 'proibida', players: 4, size: COMMON },
  { id: 'proibida', players: 5, size: SMALL, theme: 'sol', options: { style: 'propria', words: 2 }, tag: 'propria' },
  { id: 'telefone', players: 4, size: COMMON },
  { id: 'telefone', players: 4, size: SMALL, theme: 'sol', options: { style: 'desenho' }, tag: 'desenho' },
];

for (const c of CASES) {
  test(`${GAMES[c.id].name}${c.tag ? ` (${c.tag})` : ''}: do começo ao fim com ${c.players} pessoas em ${c.size.join('x')}`, async ({ page, url }) => {
    patience(120_000);
    if (c.id === 'quemsou') await page.clock.install();
    await page.setViewportSize({ width: c.size[0], height: c.size[1] });
    await seed(page, { players: c.players, theme: c.theme, perMode: { [c.id]: c.options ?? {} } });
    await openMatch(page, url, GAMES[c.id].name);
    await expect.poll(async () => (await game(page))?.game).toBe(c.id);
    let n = 0;
    const end = await playGame(page, async (where) => {
      // O relógio de teste corre à frente do das animações, que ficariam paradas no começo.
      if (c.id === 'quemsou') await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
      await page.screenshot({ path: `${SHOTS}/jogo-${c.id}${c.tag ? `-${c.tag}` : ''}-${String(n++).padStart(2, '0')}-${where}.png` });
    });

    await expect(page.locator('.final h2')).toHaveText(end.outcome!.title);
    const records = await stored<{ session: { matches: number }; history: { mode: string }[]; seen: Record<string, string[]> }>(page, 'historico');
    expect(records.session.matches).toBe(1);
    expect(records.history.map((h) => h.mode)).toEqual([c.id]);

    // De novo: mesma turma, outra partida, conteúdo que ainda não saiu.
    await page.getByRole('button', { name: 'Jogar novamente' }).click();
    await expect.poll(async () => (await game(page))!.id).not.toBe(end.id);
    const next = (await game(page))!;
    expect(next.players).toEqual(end.players);
    expect(next).toMatchObject({ number: 2, outcome: null });
    for (const id of next.used) expect(end.used).not.toContain(id);
  });
}
