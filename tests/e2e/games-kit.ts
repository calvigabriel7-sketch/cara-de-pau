/** Joga os jogos novos do começo ao fim só pela interface, conferindo cada etapa. */
import type { Page } from '@playwright/test';
import type { AmigosState } from '../../src/games/amigos/engine';
import { guesser, question, star } from '../../src/games/amigos/engine';
import { answerOf, orderOf, playing, secretOf as roleCard, sleeper, voter as cityVoter, type CidadeState } from '../../src/games/cidade/engine';
import type { DuvidoState } from '../../src/games/duvido/engine';
import { voter as chooser, type EscolhaState } from '../../src/games/escolha/engine';
import type { EuNuncaState } from '../../src/games/eununca/engine';
import { alive, preyOf, secretOf as wordCard, type ProibidaState } from '../../src/games/proibida/engine';
import { voter as famer, type ProvavelState } from '../../src/games/provavel/engine';
import { canPass, current, isRace, type QuemSouState } from '../../src/games/quemsou/engine';
import { drawing, holder, phrase, received, type TelefoneState } from '../../src/games/telefone/engine';
import { nowFight } from '../../src/games/sabendo/bracket';
import type { SabendoState } from '../../src/games/sabendo/types';
import type { GameState } from '../../src/games/types';
import type { VerdadeState } from '../../src/games/verdade/engine';
import type { Secret } from '../../src/engine/types';
import { checkLayout, expect, main, peek, stored } from './kit';

export const game = async (page: Page) => (await stored<{ game: GameState | null }>(page, 'jogo'))?.game ?? null;
export const resumeGame = (page: Page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();

/** Coloca no aparelho um jogo pronto, criado pelo motor. */
export async function injectGame(page: Page, g: object, version = 3) {
  await page.addInitScript((data) => {
    if (!localStorage.getItem('cdp:jogo')) localStorage.setItem('cdp:jogo', data);
  }, JSON.stringify({ state: { game: g }, version }));
}

const name = (g: GameState, id: string) => g.players.find((p) => p.id === id)!.name;
const person = (page: Page, who: string) => page.locator('.crowd button').filter({ hasText: new RegExp(`^${who}$`) }).last();
const say = (page: Page, text: string | RegExp) => page.getByRole('button', { name: text, exact: typeof text === 'string' });

/** Passa pela tela neutra com o nome de quem recebe o celular. */
async function gate(page: Page, who: string) {
  await expect(page.locator('.gate h2')).toHaveText(who);
  await main(page).click();
  await expect(page.locator('.gate')).toHaveCount(0);
}

/** Abre o folheto e confere que mostra exatamente o que o motor sorteou para a pessoa. */
export async function readCard(page: Page, s: Secret) {
  const text = await peek(page);
  for (const part of [s.role, s.kicker, s.main, s.note]) expect(text).toContain(part ?? '');
}

type Look = (where: string) => Promise<void>;
type Driver<S> = (page: Page, g: S, look: Look) => Promise<void>;

const duvido: Driver<DuvidoState> = async (page, g) => {
  if (g.stage === 'apostas') {
    if (g.bids.length >= 2) return page.locator('.doubt').click();
    await say(page, 'Mais').click();
    return main(page).click();
  }
  if (g.stage === 'desafio') {
    // Uma pessoa cumpre, a outra desiste.
    if (g.log.length % 2 || g.duel!.count === 0) return main(page).or(say(page, 'Valeu, +1')).last().click();
    return say(page, 'Desistiu').click();
  }
  return main(page).click();
};

const eununca: Driver<EuNuncaState> = async (page, g) => {
  const n = await page.locator('.ticks button').count();
  for (let i = 0; i < Math.min(n - 1, 1 + (g.done % 3)); i++) await page.locator('.ticks button').nth((i + g.done) % n).click();
  return main(page).click();
};

const verdade: Driver<VerdadeState> = async (page, g) => {
  if (g.stage === 'vez') return g.options.pick === 'escolhe' ? say(page, g.log.length % 2 ? 'Verdade' : 'Desafio').click() : main(page).click();
  await expect(page.locator('.play-card')).toContainText(g.text);
  return main(page).click();
};

const provavel: Driver<ProvavelState> = async (page, g) => {
  if (g.stage !== 'voto') return main(page).click();
  if (g.options.vote === 'dedo') {
    await page.locator('.ticks button').nth(g.log.length % g.players.length).click();
    return main(page).click();
  }
  const by = famer(g)!;
  await gate(page, by.name);
  await person(page, name(g, g.players[by.id === 'p0' ? 1 : 0]!.id)).click();
  return main(page).click();
};

const escolha: Driver<EscolhaState> = async (page, g, look) => {
  if (g.stage !== 'voto') return main(page).click();
  if (g.options.vote === 'mao') return main(page).click();
  const by = chooser(g)!;
  await gate(page, by.name);
  const i = g.players.indexOf(g.players.find((p) => p.id === by.id)!);
  await page.locator('.versus button').nth(i % 3 ? 0 : 1).click();
  await look('escolha');
  await main(page).click();
  if (!g.options.predict) return;
  await expect(page.getByText('E a maioria, vai de quê?')).toBeVisible();
  await page.locator('.versus button').nth(i % 2).click();
  await look('palpite');
  return main(page).click();
};

const amigos: Driver<AmigosState> = async (page, g, look) => {
  if (g.stage === 'mostra') return main(page).click();
  if (g.stage === 'palpites' && g.options.answers === 'voz') return main(page).click();
  const me = g.stage === 'segredo' ? name(g, star(g)) : guesser(g)!.name;
  await gate(page, me);
  await expect(main(page)).toBeDisabled();
  const q = question(g);
  const i = Object.keys(g.guesses).length;
  if (q.kind === 'multipla') await page.locator('.answers-grid button').nth(i % q.choices.length).click();
  else await page.locator('input.field').fill(q.kind === 'numero' ? String(3 + i) : i % 2 ? 'Pizza de calabresa' : 'Praia no fim do dia');
  // A resposta de quem está na berlinda não aparece para quem palpita.
  if (g.stage === 'palpites' && q.kind !== 'multipla') await expect(page.locator('.body')).not.toContainText(g.truth);
  await look(g.stage === 'segredo' ? 'resposta' : 'palpite');
  return main(page).click();
};

/** Toca na metade de cima ou na de baixo, em cima do próprio nome, como quem não está olhando. */
export async function press(page: Page, half: 'cima' | 'baixo') {
  const r = (await page.locator('.halves').boundingBox())!;
  await page.mouse.click(r.x + r.width * 0.6, r.y + r.height * (half === 'cima' ? 0.36 : 0.64));
}

const quemsou: Driver<QuemSouState> = async (page, g) => {
  if (g.stage !== 'jogo') return main(page).click();
  // Dois toques colados valem um só.
  await page.waitForTimeout(270);
  // Na primeira volta todos ouvem um não e passam; na segunda, uns descobrem e outros desistem.
  if (!isRace(g)) return g.quests[current(g)]!.ms === 0 && canPass(g) ? press(page, 'baixo') : g.turn % 2 ? say(page, 'Desistir').click() : press(page, 'cima');
  if (g.seen === 1 && g.options.skips >= 0) return press(page, 'baixo');
  return g.seen >= 3 ? page.clock.fastForward(g.options.time * 1000) : press(page, 'cima');
};

const proibida: Driver<ProibidaState> = async (page, g, look) => {
  if (g.stage === 'segredo') {
    const p = g.players[g.revealIndex]!;
    await expect(page.locator('.cover .name')).toHaveText(p.name);
    await readCard(page, wordCard(g, p.id));
    return main(page).click();
  }
  if (g.stale.length) {
    // Quem precisa reler consegue, e só vê a palavra segurando.
    const id = g.stale[0]!;
    await say(page, 'Rever a minha palavra').click();
    await person(page, name(g, id)).click();
    await gate(page, name(g, id));
    await readCard(page, wordCard(g, id));
    return main(page).click();
  }
  const hunter = alive(g)[g.log.length % alive(g).length]!;
  await page.locator('.doubt').click();
  await look('quem-pegou');
  await person(page, hunter.name).click();
  const victim = g.options.style === 'cacada' ? preyOf(g, hunter.id) : alive(g).find((p) => p.id !== hunter.id)!.id;
  if (g.options.style === 'propria') await person(page, name(g, victim)).click();
  if (g.options.words > 1) await page.locator('.sheet .pick').first().click();
  await expect(page.locator('.big-word')).toHaveText(g.banned[victim]![0]!.text);
  await look('valeu');
  return say(page, g.log.length === 1 ? 'Não valeu' : 'Disse!').click();
};

const telefone: Driver<TelefoneState> = async (page, g, look) => {
  const me = g.stage === 'mostra' ? '' : name(g, holder(g));
  if (g.stage === 'frase') {
    await expect(page.locator('body')).not.toContainText(phrase(g));
    expect(await peek(page)).toContain(phrase(g));
    return main(page).click();
  }
  if (g.stage === 'mostra') return main(page).click();
  if (g.options.style === 'falado') {
    await main(page).click();
    await page.locator('textarea').fill(`${phrase(g).split(' ').slice(0, 3).join(' ')} e saiu correndo`);
    await look('ouviu');
    return main(page).click();
  }
  await gate(page, me);
  if (!drawing(g)) {
    await page.locator('input.field').fill('Um bicho estranho de guarda-chuva');
    await look('legenda');
    return main(page).click();
  }
  const from = received(g);
  await expect(page.locator('.big-q')).toHaveText(from.kind === 'texto' ? from.text : '');
  await look('ler');
  await main(page).click();
  const r = (await page.locator('.easel canvas, .body canvas').first().boundingBox())!;
  const at = (x: number, y: number): [number, number] => [r.x + r.width * x, r.y + r.height * y];
  await expect(main(page)).toBeDisabled();
  for (const [a, b, c] of [[0.2, 0.2, 0.7], [0.8, 0.3, 0.4]] as const) {
    await page.mouse.move(...at(a, b));
    await page.mouse.down();
    await page.mouse.move(...at(0.5, 0.5), { steps: 5 });
    await page.mouse.move(...at(c, 0.8), { steps: 5 });
    await page.mouse.up();
  }
  await expect.poll(async () => ((await game(page)) as TelefoneState).strokes.length).toBe(2);
  await look('desenho');
  return main(page).click();
};

const cidade: Driver<CidadeState> = async (page, g, look) => {
  switch (g.stage) {
    case 'narrador':
      await person(page, g.players[0]!.name).click();
      return main(page).click();
    case 'papeis': {
      const p = playing(g)[g.revealIndex]!;
      await expect(page.locator('.cover .name')).toHaveText(p.name);
      await readCard(page, roleCard(g, p.id));
      return main(page).click();
    }
    case 'noite': {
      if (g.host) {
        const pick = page.locator('.crowd button');
        if (!g.told && (await pick.count())) await pick.first().click();
        return main(page).click();
      }
      const id = sleeper(g);
      if (g.told) {
        await readCard(page, answerOf(g, id));
        return main(page).click();
      }
      await gate(page, name(g, id));
      await expect(main(page)).toBeDisabled();
      await readCard(page, orderOf(g, id));
      const targets = page.locator('.crowd button');
      const bad = g.roles[id] === 'infiltrado';
      // Os infiltrados atacam sempre a mesma pessoa; os outros olham em volta.
      if (bad) await person(page, name(g, g.players.find((p) => g.roles[p.id] !== 'infiltrado' && !g.out.some((o) => o.id === p.id))!.id)).click();
      else await targets.nth(g.step % (await targets.count())).click();
      await look('acao');
      await main(page).click();
      return;
    }
    case 'votacao': {
      const bad = g.vote!.candidates.find((id) => g.roles[id] === 'infiltrado') ?? g.vote!.candidates[0]!;
      if (g.options.voting === 'contagem') {
        const row = page.locator('.count li').filter({ has: page.locator('b', { hasText: new RegExp(`^${name(g, bad)}$`) }) });
        await row.locator('.add').click();
        await row.locator('.add').click();
        await look('contagem');
        return main(page).click();
      }
      if (g.options.voting === 'verbal') {
        await person(page, name(g, bad)).click();
        return main(page).click();
      }
      const by = cityVoter(g)!;
      await gate(page, name(g, by));
      await expect(person(page, name(g, by))).toHaveCount(0);
      await person(page, name(g, by === bad ? g.vote!.candidates.find((id) => id !== bad)! : bad)).click();
      return main(page).click();
    }
    default: return main(page).click();
  }
};

/** Toca na resposta e confirma, quando a partida pede. */
export async function reply(page: Page, g: SabendoState, i: number) {
  const box = page.locator('.options button').nth(i);
  await expect(box).toContainText(g.q!.options[i]!);
  await box.click();
  if (!g.options.confirm || g.mode === 'relampago') return;
  // Antes de confirmar, nada mostra se está certa.
  await expect(box).toHaveAttribute('aria-checked', 'true');
  expect(((await game(page)) as SabendoState).stage).toBe('pergunta');
  await expect(page.locator('.options .yes, .options .no, .result')).toHaveCount(0);
  await say(page, /^Confirmar/).click();
}
export const missOf = (g: SabendoState) => g.q!.options.findIndex((_, i) => i !== g.q!.right && !g.q!.gone.includes(i));

const sabendo: Driver<SabendoState> = async (page, g, look) => {
  const q = g.q;
  if (g.stage === 'vez' && g.mode === 'relampago') {
    await main(page).click();
    return page.clock.runFor(3200);
  }
  if (g.stage === 'aposta') {
    const bets = page.locator('.quick-bets button');
    await (g.used.length % 3 === 1 ? bets.last() : bets.first()).click();
    await look('aposta-feita');
    return main(page).click();
  }
  if (g.stage !== 'pergunta' || !q) return main(page).click();
  await expect(page.locator('.ask')).toHaveText(q.text);
  if (g.mode === 'relampago') {
    const t = g.tally[q.by]!;
    if (t.asked >= 6) return page.clock.runFor(g.options.run * 1000);
    // Dois toques colados valem um só.
    await page.clock.runFor(300);
    if (t.asked === 2 && g.options.skip && !t.skipped) return say(page, 'Pular').click();
    return reply(page, g, t.asked % 3 ? q.right : missOf(g));
  }
  if (g.mode === 'passa' && g.used.length % 3 === 1) {
    const giving = say(page, 'Ninguém sabe');
    return ((await giving.isVisible()) ? giving : say(page, /^Passar para/)).click();
  }
  // Um sabe tudo; os outros erram sempre, ou acertam uma sim e uma não. Assim toda modalidade termina, com desempate e tudo.
  const ace = g.mode === 'duelo' ? nowFight(g.bracket!)!.a : g.mode === 'equipes' ? g.sides[0]!.id : g.order[0];
  const hit = q.by === ace || (!['sobrevivencia', 'duelo'].includes(g.mode) && !g.extra && g.used.length % 2 === 0);
  const i = hit ? q.right : missOf(g);
  await page.locator('.options button').nth(i).click();
  if (g.options.confirm) {
    await look('marcada');
    await page.locator('.options button').nth(i).click();
  }
  if (g.options.confirm) await reply(page, g, i);
};

const DRIVERS = { sabendo, duvido, eununca, verdade, provavel, escolha, amigos, quemsou, proibida, telefone, cidade } as unknown as Record<GameState['game'], Driver<GameState>>;

/** Joga até o resultado. `shot` recebe cada etapa nova, para foto. */
export async function playGame(page: Page, shot?: (where: string) => Promise<void>, onStage?: (g: GameState) => Promise<void>): Promise<GameState> {
  const seen = new Set<string>();
  const look: Look = async (where) => {
    if (seen.has(where)) return;
    seen.add(where);
    await page.waitForTimeout(260);
    await checkLayout(page, where);
    await shot?.(where);
  };
  for (let guard = 0; guard < 500; guard++) {
    const g = (await game(page))!;
    if (g.stage === 'veredito') await expect(main(page)).toBeEnabled();
    const first = !seen.has(g.stage);
    await look(g.stage);
    if (first) await onStage?.(g);
    if (g.outcome) return g;
    const now = JSON.stringify(g);
    await DRIVERS[g.game](page, g, look);
    await expect.poll(async () => JSON.stringify(await game(page)), { message: `${g.game} não andou em ${g.stage}` }).not.toBe(now);
  }
  throw new Error('O jogo não terminou');
}
