/** Joga partidas inteiras de Tá Sabendo?, com jogadas sorteadas, conferindo o que vale sempre. */
import { expect, it } from 'vitest';
import { pick, seededRng, type Rng } from '../../src/engine/rng';
import type { Id } from '../../src/engine/types';
import { GAMES } from '../../src/games/catalog';
import type { QuizMode, SabendoOptions } from '../../src/games/sabendo/card';
import { answer, begin, catChoices, closeTeams, create, giveUp, moveOn, placeBet, problem, timeUp } from '../../src/games/sabendo/engine';
import { canHelp, HELPS_FOR, useHelp } from '../../src/games/sabendo/helps';
import { canPass, pass } from '../../src/games/sabendo/modes/passa';
import { skip } from '../../src/games/sabendo/modes/relampago';
import { betRange } from '../../src/games/sabendo/score';
import type { SabendoState } from '../../src/games/sabendo/types';
import type { Setup } from '../../src/games/types';
import { anyOptions, checkEnd, must, NOW, resaved, runMany, setup } from './games-kit';

export const MODES: QuizMode[] = ['classico', 'passa', 'duelo', 'tudo', 'relampago', 'sobrevivencia', 'equipes'];
export const variant = (mode: QuizMode) => GAMES.sabendo.variants!.find((v) => v.id === mode)!;

export const quiz = (mode: QuizMode, n: number, options: Partial<SabendoOptions> = {}, seed = 1, extra: Partial<Setup<SabendoOptions>> = {}): SabendoState =>
  create(setup<SabendoOptions>('sabendo', n, { ...(variant(mode).defaults as Partial<SabendoOptions>), ...options, mode }, seed, extra));

/** Responde certo ou errado de propósito. */
export const hit = (g: SabendoState, now = NOW + 1000) => answer(g, g.q!.right, now);
export const miss = (g: SabendoState, now = NOW + 1000) => answer(g, [0, 1, 2, 3].find((i) => i !== g.q!.right && !g.q!.gone.includes(i))!, now);
/** Abre a próxima pergunta, seja qual for a etapa de antes. */
export function open(g: SabendoState, now = NOW): SabendoState {
  if (g.stage === 'times') return open(closeTeams(g), now);
  if (g.stage === 'resposta' || g.stage === 'volta') return open(moveOn(g), now);
  if (g.stage === 'aposta') return placeBet(g, betRange(g, g.order[g.turn]!).min, now);
  return g.stage === 'vez' || g.stage === 'chave' ? begin(g, now) : g;
}

export interface Trace { questions: { by: Id; level: string; round: number; cat: string; right: number; id: string }[]; steps: number }

/** Uma jogada qualquer entre as que a tela permitiria agora. `skill` é a chance de acertar. */
function move(g: SabendoState, rng: Rng, now: number, skill: (id: Id) => number): SabendoState {
  switch (g.stage) {
    case 'times': return closeTeams(g);
    case 'vez': case 'chave': case 'aposta': {
      const help = HELPS_FOR[g.mode].find((h) => canHelp(g, h));
      if (help && rng() < 0.3) return useHelp(g, help, now, help === 'categoria' ? pick(rng, catChoices(g)) : undefined);
      if (g.stage !== 'aposta') return begin(g, now);
      const r = betRange(g, g.order[g.turn]!);
      const x = rng();
      return placeBet(g, x < 0.2 && r.all ? r.all : x < 0.5 ? r.min : Math.round(r.min + rng() * (r.max - r.min)), now);
    }
    case 'pergunta': {
      const help = HELPS_FOR[g.mode].filter((h) => canHelp(g, h));
      if (help.length && rng() < 0.2) { const h = pick(rng, help); return useHelp(g, h, now, h === 'amigo' ? pick(rng, g.players).id : h === 'categoria' ? pick(rng, catChoices(g)) : undefined); }
      if (canPass(g) && rng() < 0.35) return pass(g, now);
      if (g.mode === 'passa' && !canPass(g) && rng() < 0.15) return giveUp(g, now);
      if (g.mode === 'relampago' && g.options.skip && rng() < 0.15) return skip(g, now);
      if ((g.clock || g.talking) && rng() < (g.mode === 'relampago' ? 0.05 : 0.08)) return timeUp(g, now);
      const free = [0, 1, 2, 3].filter((i) => !g.q!.gone.includes(i));
      const ready = g.talking ? timeUp(g, now) : g;
      return answer(ready, rng() < skill(g.q!.by) ? g.q!.right : pick(rng, free), now);
    }
    default: return moveOn(g);
  }
}

/** O que precisa ser verdade em qualquer momento. */
function check(g: SabendoState): void {
  must(new Set(g.used).size === g.used.length, 'pergunta repetida em used');
  for (const s of g.sides) must(Number.isInteger(g.score[s.id]!), `placar quebrado: ${g.score[s.id]}`);
  if (g.mode === 'tudo') for (const s of g.sides) must(g.score[s.id]! >= 0, 'pontos negativos na aposta');
  if (g.stage === 'pergunta' || g.stage === 'resposta') {
    const q = g.q!;
    must(q.options.length === 4 && new Set(q.options).size === 4, 'alternativas');
    must(!q.gone.includes(q.right), 'a certa foi cortada');
    must(q.gone.length <= 2, 'cortou demais');
    must(g.outAt[q.by] === undefined || g.stage === 'resposta', 'pergunta para quem já saiu');
  }
  if (g.stage === 'pergunta') must(g.q!.result === null && g.q!.picked === null, 'resposta aberta cedo demais');
  for (const h of Object.values(g.helps).flatMap((x) => Object.values(x))) must(h >= 0, 'ajuda negativa');
  for (const [id, n] of Object.entries(g.lives)) must(n >= 0 && n <= g.options.lives, `vidas de ${id}: ${n}`);
}

export function playOut(start: SabendoState, rng: Rng = seededRng(5), skill: (id: Id) => number = () => 0.55, onStep?: (g: SabendoState) => void): { end: SabendoState; trace: Trace } {
  let g = start;
  let now = NOW;
  const trace: Trace = { questions: [], steps: 0 };
  let last = '';
  while (g.stage !== 'resultado') {
    if (trace.steps++ > 40_000) throw new Error(`não acaba: ${g.mode}, rodada ${g.round}`);
    now += 1500;
    // Fechar e abrir o app no meio não muda nada.
    const before = trace.steps % 7 === 0 ? resaved(g) : g;
    g = move(before, rng, now, skill);
    check(g);
    onStep?.(g);
    const key = g.q ? `${g.q.id}-${g.used.length}-${g.q.shownAt}` : '';
    if (g.stage === 'pergunta' && g.q!.by === g.q!.from && key !== last) {
      last = key;
      trace.questions.push({ by: g.q!.by, level: g.q!.level, round: g.round, cat: g.q!.cat, right: g.q!.right, id: g.q!.id });
    }
  }
  return { end: g, trace };
}

/** Partidas sorteadas de uma modalidade. Cada arquivo de teste fica com algumas, para rodarem lado a lado. */
export const simulate = (...modes: QuizMode[]) => {
  for (const mode of modes)
    it(`${variant(mode).name}: qualquer combinação de regras chega ao fim com um resultado inteiro`, () => {
      let played = 0;
      runMany('sabendo', 160, (n, seed, rng) => {
        const s = setup<SabendoOptions>('sabendo', n, { ...anyOptions<SabendoOptions>('sabendo', n, rng), mode, rounds: 1 + (seed % 6) }, seed);
        if (problem(s)) return;
        played++;
        checkEnd(playOut(create(s), seededRng(seed + 99), (id) => 0.25 + (Number(id.replace(/\D/g, '')) % 5) * 0.15).end);
      });
      expect(played).toBeGreaterThan(100);
    });
};
