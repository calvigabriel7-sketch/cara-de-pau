import { describe, expect, it } from 'vitest';
import { pick, seededRng } from '../../src/engine/rng';
import type { DuvidoOptions } from '../../src/games/duvido/card';
import { bid, canBid, canRaise, count, create, current, doubt, giveUp, go, lastBid, loserOf, minBid, overrule, question, settle, swap, timeout, type DuvidoState } from '../../src/games/duvido/engine';
import { anyOptions, checkEnd, custom, must, NOW, resaved, runMany, setup } from './games-kit';

const start = (n: number, o: Partial<DuvidoOptions> = {}, seed = 1) => create(setup<DuvidoOptions>('duvido', n, o, seed));
const rng = seededRng(9);
/** Aposta, duvida e resolve: `ok` = o desafiado cumpriu. */
const duel = (g: DuvidoState, ok: boolean) => {
  let x = go(doubt(g.bids.length ? g : bid(g, 3)), NOW);
  if (ok) while (x.stage === 'desafio') x = count(x, 1);
  else x = giveUp(count(x, 1));
  return x;
};

describe('Duvido!: apostas', () => {
  it('só sobem, respeitam o aumento mínimo e passam a vez', () => {
    const g = start(4, { step: 2, first: 3 });
    expect(minBid(g)).toBe(3);
    expect(() => bid(g, 2)).toThrow();
    const a = bid(g, 5);
    expect(lastBid(a)).toEqual({ by: g.order[0], n: 5 });
    expect(current(a)).toBe(g.order[1]);
    expect(minBid(a)).toBe(7);
    for (const n of [5, 6, 4, 0, -1, 7.5]) expect(canBid(a, n), String(n)).toBe(false);
    expect(() => bid(a, 6)).toThrow();
    expect(bid(a, 9).bids.map((b) => b.n)).toEqual([5, 9]);
  });

  it('com aposta máxima, ninguém passa dela, e no limite só resta duvidar', () => {
    const g = bid(start(3, { cap: 10 }), 9);
    expect(canBid(g, 11)).toBe(false);
    const top = bid(g, 10);
    expect(canRaise(top)).toBe(false);
    expect(() => bid(top, 11)).toThrow();
    expect(doubt(top).stage).toBe('duvido');
    // Primeira aposta maior que o limite não trava o jogo.
    expect(canRaise(start(3, { cap: 10, first: 20 }))).toBe(true);
  });

  it('não dá para duvidar sem aposta, nem trocar a pergunta depois dela', () => {
    const g = start(3);
    expect(() => doubt(g)).toThrow();
    const other = swap(g);
    expect(question(other)).not.toBe(question(g));
    expect(current(other)).toBe(current(g));
    expect(() => swap(bid(g, 1))).toThrow();
  });

  it('acabou o tempo de decidir: o primeiro aposta o mínimo, os outros duvidam', () => {
    const g = timeout(start(3, { decide: 10, first: 4 }));
    expect(g.bids).toEqual([{ by: g.order[0], n: 4 }]);
    expect(timeout(g)).toMatchObject({ stage: 'duvido', duel: { doubter: g.order[1], challenged: g.order[0] } });
  });
});

describe('Duvido!: confronto', () => {
  it('quem duvida enfrenta sempre o último a apostar', () => {
    let g = start(5);
    for (const n of [3, 5, 8]) g = bid(g, n);
    expect(doubt(g).duel).toMatchObject({ doubter: g.order[3], challenged: g.order[2], need: 8, count: 0 });
    // Dando a volta na roda, continua sendo quem falou por último.
    for (const n of [9, 10]) g = bid(g, n);
    expect(doubt(g).duel).toMatchObject({ doubter: g.order[0], challenged: g.order[4], need: 10 });
  });

  it('chegar no número vence na hora, e o contador não fica negativo', () => {
    let g = go(doubt(bid(start(3), 2)), NOW);
    expect(g.clock!.endsAt).toBe(NOW + 30_000);
    expect(count(g, -1).duel!.count).toBe(0);
    g = count(count(count(g, 1), -1), 1);
    expect(g.stage).toBe('desafio');
    g = count(g, 1);
    expect(g).toMatchObject({ stage: 'veredito', clock: null, duel: { ok: true, count: 2 } });
    expect(() => count(g, 1)).toThrow();
  });

  it('cumpriu: quem duvidou perde. Não cumpriu: perde quem prometeu', () => {
    const g = start(4);
    const won = duel(g, true);
    expect(loserOf(won.duel!)).toBe(g.order[1]);
    expect(settle(won, rng).order).toEqual([g.order[0], g.order[2], g.order[3]]);
    const lost = duel(g, false);
    expect(loserOf(lost.duel!)).toBe(g.order[0]);
    expect(settle(lost, rng).order).toEqual(g.order.slice(1));
  });

  it('a roda pode corrigir a contagem antes de valer', () => {
    const g = start(4);
    const fixed = overrule(duel(g, false), true);
    expect(settle(fixed, rng).order).not.toContain(g.order[1]);
    expect(settle(fixed, rng).log[0]).toMatchObject({ ok: true, lost: g.order[1] });
  });
});

describe('Duvido!: vidas, eliminação e fim', () => {
  it('com vidas, perder um desafio não tira do jogo', () => {
    const g = start(3, { lives: 2 });
    const after = settle(duel(g, false), rng);
    expect(after.lives[g.order[0]!]).toBe(1);
    expect(after.order).toEqual(g.order);
    const out = settle(duel({ ...after, turn: 0 }, false), rng);
    expect(out.lives[g.order[0]!]).toBe(0);
    expect(out.order).not.toContain(g.order[0]);
  });

  it('depois do confronto vem pergunta nova, com a mesa limpa', () => {
    const g = start(4);
    const next = settle(duel(g, false), rng);
    expect(next).toMatchObject({ stage: 'apostas', bids: [], duel: null, clock: null });
    expect(question(next)).not.toBe(question(g));
    expect(next.used).toHaveLength(2);
  });

  it('quem abre a próxima pergunta segue a regra escolhida, e nunca é alguém que saiu', () => {
    const g = start(5, { lives: 2, opener: 'perdeu' });
    expect(current(settle(duel(g, false), rng))).toBe(g.order[0]);
    const next = start(5, { lives: 2, opener: 'seguinte' });
    expect(current(settle(duel(next, false), rng))).toBe(next.order[1]);
    for (const opener of ['perdeu', 'seguinte', 'sorteio'] as const) {
      const x = start(5, { opener });
      const after = settle(duel(x, false), rng);
      expect(after.order).toContain(current(after));
    }
    // O último da ordem sai: a vez volta para o começo.
    const tail = start(3);
    const last = settle(duel({ ...tail, turn: 2 }, false), rng);
    expect(last.order).toContain(current(last));
  });

  it('o jogo só acaba com um sobrevivente, que é quem vence', () => {
    let g = start(4, { lives: 1 });
    for (let i = 0; i < 2; i++) {
      g = settle(duel(g, true), rng);
      expect(g.outcome).toBeNull();
    }
    const [a, b] = g.order;
    const end = settle(duel({ ...g, turn: 0 }, true), rng);
    expect(end.outcome).toMatchObject({ winners: [a], tone: 'vitoria' });
    expect(end.outcome!.ranking[0]).toEqual([a]);
    expect(end.outcome!.ranking[1]).toEqual([b]);
    expect(end.outcome!.ranking.flat()).toHaveLength(4);
  });

  it('desafio escrito pela turma vira pergunta', () => {
    const g = create({ ...setup<DuvidoOptions>('duvido', 3, { packs: ['proprios'] }), custom: custom('desafio', 'apelidos do Beto') });
    expect(question(g)).toBe('Até quanto você vai citando apelidos do Beto?');
  });
});

it('2.000 partidas com regras sorteadas terminam com um só vencedor', () => {
  runMany('duvido', 2000, (n, seed, r) => {
    let g = create({ ...setup<DuvidoOptions>('duvido', n, anyOptions('duvido', n, r), seed), custom: custom('desafio', 'coisas da turma') });
    const lives = g.options.lives;
    for (let i = 0; g.stage !== 'resultado'; i++) {
      must(i < 40_000, `sem fim em ${g.stage}`);
      const before = g;
      switch (g.stage) {
        case 'apostas':
          must(g.lives[current(g)]! > 0, 'eliminado na vez');
          if (g.bids.length && (!canRaise(g) || r() < 0.4)) g = doubt(g);
          else if (r() < 0.1) g = timeout(g);
          else g = bid(g, Math.min(minBid(g) + Math.floor(r() * 3), g.options.cap || 999));
          break;
        case 'duvido':
          must(g.duel!.doubter !== g.duel!.challenged && g.duel!.challenged === before.bids.at(-1)!.by, 'desafiou a pessoa errada');
          g = go(g, NOW);
          break;
        case 'desafio': g = r() < 0.15 ? giveUp(g) : count(g, r() < 0.9 ? 1 : -1); break;
        case 'veredito': g = settle(r() < 0.1 ? overrule(g, pick(r, [true, false])) : g, r); break;
      }
      // Gravar e reabrir a cada etapa pesa: uma partida em cada oito basta para provar que nada se perde.
      if (seed % 8 === 0 && g.stage !== before.stage) g = resaved(g);
    }
    checkEnd(g);
    must(g.order.length === 1 && g.outcome!.winners[0] === g.order[0], 'vencedor não é quem sobrou');
    must(g.log.filter((l) => l.out).length === n - 1, 'saídas');
    for (const p of g.players) must(g.lives[p.id] === lives - g.log.filter((l) => l.lost === p.id).length, 'vidas não batem');
    const asked = g.log.map((l) => l.question);
    if (g.deck.length > asked.length) must(new Set(asked).size === asked.length, 'pergunta repetida');
  });
});
