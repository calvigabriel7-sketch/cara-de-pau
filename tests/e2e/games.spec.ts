import { mkdirSync } from 'node:fs';
import { GAMES } from '../../src/games/catalog';
import type { GameId } from '../../src/games/types';
import type { QuizMode } from '../../src/games/sabendo/card';
import { game, playGame } from './games-kit';
import { expect, openMatch, seed, stored, patience, test } from './kit';

const SHOTS = 'test-results/etapas';
mkdirSync(SHOTS, { recursive: true });

const SMALL: [number, number] = [320, 568];
const COMMON: [number, number] = [360, 640];
const TALL: [number, number] = [393, 852];

interface Case { id: GameId; players: number; size: [number, number]; theme?: 'noite' | 'sol'; options?: object; tag?: string; way?: QuizMode }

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
  { id: 'sabendo', way: 'classico', players: 4, size: COMMON, options: { rounds: 2 }, tag: 'classico' },
  { id: 'sabendo', way: 'classico', players: 12, size: SMALL, theme: 'sol', options: { rounds: 1, time: 0, confirm: false }, tag: 'classico-direto' },
  { id: 'sabendo', way: 'passa', players: 4, size: COMMON, theme: 'sol', options: { rounds: 2 }, tag: 'passa' },
  { id: 'sabendo', way: 'passa', players: 3, size: SMALL, options: { rounds: 2, passCost: 2, helpHalf: 1, helpFriend: 1, helpDouble: 1, helpTime: 1 }, tag: 'passa-ajudas' },
  { id: 'sabendo', way: 'duelo', players: 2, size: SMALL, tag: 'duelo' },
  { id: 'sabendo', way: 'duelo', players: 5, size: COMMON, theme: 'sol', options: { series: 3, pairing: 'manual' }, tag: 'duelo-chave' },
  { id: 'sabendo', way: 'duelo', players: 4, size: TALL, options: { series: 0, best: 1, cup: 'todos' }, tag: 'duelo-todos' },
  { id: 'sabendo', way: 'tudo', players: 4, size: COMMON, options: { rounds: 3 }, tag: 'tudo' },
  { id: 'sabendo', way: 'tudo', players: 3, size: SMALL, theme: 'sol', options: { rounds: 3, broke: 'sai', helpCat: 1 }, tag: 'tudo-sai' },
  { id: 'sabendo', way: 'relampago', players: 3, size: COMMON, options: { run: 30 }, tag: 'relampago' },
  { id: 'sabendo', way: 'relampago', players: 2, size: SMALL, theme: 'sol', options: { run: 30, wrong: 'tempo', helpHalf: 1, helpTime: 1 }, tag: 'relampago-ajudas' },
  { id: 'sabendo', way: 'sobrevivencia', players: 4, size: COMMON, options: { lives: 2 }, tag: 'sobrevivencia' },
  { id: 'sabendo', way: 'sobrevivencia', players: 6, size: SMALL, theme: 'sol', options: { lives: 1, helpFriend: 1, helpTime: 1, helpCat: 1 }, tag: 'sobrevivencia-ajudas' },
  { id: 'sabendo', way: 'equipes', players: 5, size: COMMON, options: { rounds: 2 }, tag: 'equipes' },
  { id: 'sabendo', way: 'equipes', players: 12, size: SMALL, theme: 'sol', options: { rounds: 1, teams: 6, forming: 'manual', talk: 0 }, tag: 'equipes-seis' },
];

for (const c of CASES) {
  test(`${GAMES[c.id].name}${c.tag ? ` (${c.tag})` : ''}: do começo ao fim com ${c.players} pessoas em ${c.size.join('x')}`, async ({ page, url }) => {
    patience(150_000);
    const ticking = c.id === 'quemsou' || c.way === 'relampago';
    if (ticking) await page.clock.install();
    await page.setViewportSize({ width: c.size[0], height: c.size[1] });
    await seed(page, { players: c.players, theme: c.theme, perMode: c.way ? { [`${c.id}:${c.way}`]: c.options ?? {} } : { [c.id]: c.options ?? {} } });
    const way = GAMES.sabendo.variants!.find((v) => v.id === c.way);
    await openMatch(page, url, GAMES[c.id].name, way?.name);
    await expect.poll(async () => (await game(page))?.game).toBe(c.id);
    let n = 0;
    const end = await playGame(page, async (where) => {
      // O relógio de teste corre à frente do das animações, que ficariam paradas no começo.
      if (ticking) await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
      await page.screenshot({ path: `${SHOTS}/jogo-${c.id}${c.tag ? `-${c.tag}` : ''}-${String(n++).padStart(2, '0')}-${where}.png` });
    });

    await expect(page.locator('.final h2')).toHaveText(end.outcome!.title);
    const records = await stored<{ session: { matches: number }; history: { mode: string; variant?: string }[]; seen: Record<string, string[]> }>(page, 'historico');
    expect(records.session.matches).toBe(1);
    expect(records.history.map((h) => [h.mode, h.variant])).toEqual([[c.id, way?.name]]);

    // De novo: mesma turma, outra partida, conteúdo que ainda não saiu.
    await page.getByRole('button', { name: 'Jogar novamente' }).click();
    await expect.poll(async () => (await game(page))!.id).not.toBe(end.id);
    const next = (await game(page))!;
    expect(next.players).toEqual(end.players);
    expect(next).toMatchObject({ number: 2, outcome: null });
    for (const id of next.used) expect(end.used).not.toContain(id);
  });
}
