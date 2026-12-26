import { describe, expect, it } from 'vitest';
import { pick, randInt, seededRng, shuffle } from '../../src/engine/rng';
import type { EscolhaOptions } from '../../src/games/escolha/card';
import * as escolha from '../../src/games/escolha/engine';
import type { EuNuncaOptions } from '../../src/games/eununca/card';
import * as eununca from '../../src/games/eununca/engine';
import type { ProvavelOptions } from '../../src/games/provavel/card';
import * as provavel from '../../src/games/provavel/engine';
import type { VerdadeOptions } from '../../src/games/verdade/card';
import * as verdade from '../../src/games/verdade/engine';
import { TRUTHS } from '../../src/games/verdade/content';
import { anyOptions, checkEnd, custom, must, resaved, runMany, setup } from './games-kit';

const rng = seededRng(4);

describe('Eu Nunca', () => {
  const make = (n: number, o: Partial<EuNuncaOptions> = {}) => eununca.create(setup<EuNuncaOptions>('eununca', n, o));

  it('cinco dedos: quem já fez perde um, quem zera sai, e sobra o mais comportado', () => {
    let g = make(3, { style: 'dedos', fingers: 3 });
    g = eununca.confess(g, ['p0', 'p1']);
    expect(g.fingers).toEqual({ p0: 2, p1: 2, p2: 3 });
    g = eununca.confess(eununca.confess(g, ['p0']), ['p0']);
    expect(eununca.inPlay(g).map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(() => eununca.confess(g, ['p0'])).toThrow(/saiu/);
    g = eununca.confess(eununca.confess(g, ['p1']), ['p1']);
    expect(g.outcome).toMatchObject({ winners: ['p2'], tone: 'vitoria' });
  });

  it('todos zerando juntos, ninguém vence', () => {
    let g = make(3, { style: 'dedos', fingers: 3 });
    for (let i = 0; i < 3; i++) g = eununca.confess(g, ['p0', 'p1', 'p2']);
    expect(g.outcome).toMatchObject({ winners: [], tone: 'queda' });
  });

  it('pular não conta nem tira nada, e o estilo livre não tem vencedor', () => {
    let g = make(3, { style: 'livre', rounds: 5 });
    const first = g.deck[0]!.text;
    g = eununca.skip(g);
    expect(g).toMatchObject({ done: 0, at: 1 });
    expect(g.deck[1]!.text).not.toBe(first);
    expect(first).toMatch(/^Eu nunca /);
    for (let i = 0; i < 5; i++) g = eununca.confess(g, []);
    expect(g.outcome).toMatchObject({ winners: [], ranking: [], points: {} });
  });
});

describe('Verdade ou Desafio', () => {
  const make = (n: number, o: Partial<VerdadeOptions> = {}, extra = {}) => verdade.create(setup<VerdadeOptions>('verdade', n, o, 2, extra));

  it('a pessoa escolhe o tipo; passar a vez não tira ponto', () => {
    let g = make(3, { rounds: 1, scoring: true, shuffleOrder: false });
    expect(() => verdade.draw(g, rng)).toThrow();
    g = verdade.draw(g, rng, 'desafio');
    expect(g).toMatchObject({ stage: 'carta', kind: 'desafio' });
    g = verdade.finishTurn(g, true, rng);
    g = verdade.finishTurn(verdade.draw(g, rng, 'verdade'), true, rng);
    g = verdade.finishTurn(verdade.draw(g, rng, 'verdade'), false, rng);
    expect(g.outcome).toMatchObject({ winners: ['p0'], points: { p0: 2, p1: 1, p2: 0 } });
  });

  it('trocar a carta mantém o tipo, e {outro} nunca é a própria pessoa', () => {
    const own = custom('verdade', 'O que {outro} esconde?', 'Qual é o segredo de {outro}?');
    for (let i = 0; i < 40; i++) {
      const g = verdade.draw(make(4, { packs: ['proprios'], pick: 'verdade', shuffleOrder: false }, { custom: own }), seededRng(i));
      expect(g.text).not.toMatch(/\{|Pessoa 0/);
      const other = verdade.another(g, rng);
      expect(other).toMatchObject({ kind: 'verdade', stage: 'carta' });
      expect(other.text.slice(0, 5)).not.toBe(g.text.slice(0, 5));
    }
  });

  it('sem desafio no nível marcado, explica em vez de travar', () => {
    const s = setup<VerdadeOptions>('verdade', 3, { packs: ['proprios'] }, 1, { custom: custom('verdade', 'Só tem verdade aqui?') });
    expect(verdade.problem(s)).toMatch(/desafios/);
    expect(verdade.problem({ ...s, options: { ...s.options, pick: 'verdade' } })).toBeNull();
  });

  it('com a garrafa, cada volta passa por todos e ninguém joga duas vezes seguidas', () => {
    for (let seed = 0; seed < 60; seed++) {
      const r = seededRng(seed);
      let g = verdade.create(setup<VerdadeOptions>('verdade', 5, { rounds: 3, pick: 'sorteio' }, seed));
      while (g.stage !== 'resultado') g = verdade.finishTurn(verdade.draw(g, r), true, r);
      const who = g.log.map((l) => l.who);
      for (let lap = 0; lap < 3; lap++) expect(new Set(who.slice(lap * 5, lap * 5 + 5)).size).toBe(5);
      for (let i = 1; i < who.length; i++) expect(who[i]).not.toBe(who[i - 1]);
    }
    expect(TRUTHS.length).toBeGreaterThan(50);
  });
});

describe('Quem É Mais Provável?', () => {
  const make = (n: number, o: Partial<ProvavelOptions> = {}) => provavel.create(setup<ProvavelOptions>('provavel', n, o));

  it('voto secreto: um de cada, na ordem, e empate divide a fama', () => {
    let g = provavel.openVote(make(4, { vote: 'secreta' as ProvavelOptions['vote'], rounds: 5 }));
    expect(() => provavel.cast(g, 'p2', 'p0')).toThrow();
    for (const [by, to] of [['p0', 'p1'], ['p1', 'p1'], ['p2', 'p3'], ['p3', 'p3']] as const) g = provavel.cast(g, by, to);
    expect(g).toMatchObject({ stage: 'mostra', fame: { p0: 0, p1: 1, p2: 0, p3: 1 } });
    expect(g.log[0]!.picked).toEqual(['p1', 'p3']);
  });

  it('a pergunta usa nomes da roda e não vale ponto de campeonato', () => {
    let g = make(4, { rounds: 5 });
    for (const c of g.deck) expect(c.text).toMatch(/^Quem é mais provável de [^{}]+\?$/);
    for (let i = 0; i < 5; i++) g = provavel.next(provavel.point(provavel.openVote(g), ['p2']));
    expect(g.outcome).toMatchObject({ winners: [], ranking: [], points: { p2: 5 } });
    expect(make(4, { names: false }).deck.some((c) => /Pessoa/.test(c.text))).toBe(false);
  });
});

describe('Escolha Impossível', () => {
  const make = (n: number, o: Partial<EscolhaOptions> = {}, extra = {}) => escolha.create(setup<EscolhaOptions>('escolha', n, o, 1, extra));

  it('pontua quem adivinha a maioria, não quem está nela', () => {
    let g = escolha.openVote(make(3, { vote: 'secreta', predict: true }));
    expect(() => escolha.answer(g, 'p0', 'a')).toThrow(/palpite/);
    g = escolha.answer(escolha.answer(escolha.answer(g, 'p0', 'a', 'b'), 'p1', 'a', 'a'), 'p2', 'b', 'a');
    expect(g.log[0]).toMatchObject({ count: { a: 2, b: 1 }, hits: ['p1', 'p2'] });
    expect(g.points).toEqual({ p0: 0, p1: 1, p2: 1 });
  });

  it('empate não dá ponto a ninguém, e com mãos levantadas a roda só conta um lado', () => {
    let g = escolha.openVote(make(4, { vote: 'secreta', predict: true }));
    for (const [id, s] of [['p0', 'a'], ['p1', 'a'], ['p2', 'b'], ['p3', 'b']] as const) g = escolha.answer(g, id, s, 'a');
    expect(g.points).toEqual({ p0: 0, p1: 0, p2: 0, p3: 0 });
    const h = escolha.openVote(make(5, { vote: 'mao' }));
    expect(escolha.hands(h, 2).log[0]!.count).toEqual({ a: 2, b: 3 });
    expect(() => escolha.hands(h, 6)).toThrow();
  });

  it('dilema da turma precisa das duas opções', () => {
    const s = setup<EscolhaOptions>('escolha', 3, { packs: ['proprios'] }, 1, { custom: custom('dilema', 'só uma coisa') });
    expect(escolha.problem(s)).toBeTruthy();
    const g = make(3, { packs: ['proprios'] }, { custom: custom('dilema', 'dormir na praia / dormir no carro') });
    expect(escolha.now(g)).toMatchObject({ a: 'dormir na praia', b: 'dormir no carro' });
  });
});

describe('festas inteiras com regras sorteadas', () => {
  it('Eu Nunca: 800 partidas', () => {
    runMany('eununca', 800, (n, seed, r) => {
      const s = setup<EuNuncaOptions>('eununca', n, anyOptions('eununca', n, r), seed, { custom: custom('frase', 'vi o Beto acordar cedo', 'a', 'b', 'c', 'd') });
      if (eununca.problem(s)) return;
      let g = eununca.create(s);
      for (let i = 0; g.stage !== 'resultado'; i++) {
        must(i < 2000, 'sem fim');
        const p = eununca.inPlay(g).map((x) => x.id);
        g = r() < 0.1 ? eununca.skip(g) : r() < 0.005 ? eununca.end(g) : eununca.confess(g, g.options.style === 'livre' ? [] : shuffle(r, p).slice(0, randInt(r, 0, p.length)));
        if (r() < 0.1) g = resaved(g);
      }
      checkEnd(g);
    });
  });

  it('Verdade ou Desafio: 500 partidas', () => {
    runMany('verdade', 500, (n, seed, r) => {
      const s = setup<VerdadeOptions>('verdade', n, anyOptions('verdade', n, r), seed);
      if (verdade.problem(s)) return;
      let g = verdade.create(s);
      for (let i = 0; g.stage !== 'resultado'; i++) {
        must(i < 2000, 'sem fim');
        if (g.stage === 'vez') g = g.log.length > 60 ? verdade.end(g) : verdade.draw(g, r, pick(r, ['verdade', 'desafio'] as const));
        else g = r() < 0.2 ? verdade.another(g, r) : verdade.finishTurn(g, r() < 0.8, r);
        must(!g.text.includes('{'), g.text);
      }
      // O baralho dá a volta quando a noite é longa: aí a repetição é permitida.
      checkEnd(g);
    });
  });

  it('Quem É Mais Provável? e Escolha Impossível: 500 partidas de cada', () => {
    runMany('provavel', 500, (n, seed, r) => {
      const s = setup<ProvavelOptions>('provavel', n, anyOptions('provavel', n, r), seed);
      if (provavel.problem(s)) return;
      let g = provavel.create(s);
      while (g.stage !== 'resultado') {
        const ids = g.players.map((p) => p.id);
        if (g.stage === 'pergunta') g = r() < 0.1 ? provavel.swap(g) : provavel.openVote(g);
        else if (g.stage === 'voto') g = g.options.vote === 'dedo' ? provavel.point(g, r() < 0.1 ? [] : [pick(r, ids)]) : provavel.cast(g, provavel.voter(g)!.id, pick(r, ids));
        else g = resaved(provavel.next(g));
      }
      checkEnd(g);
    });
    runMany('escolha', 500, (n, seed, r) => {
      const s = setup<EscolhaOptions>('escolha', n, anyOptions('escolha', n, r), seed);
      if (escolha.problem(s)) return;
      let g = escolha.create(s);
      while (g.stage !== 'resultado') {
        if (g.stage === 'dilema') g = r() < 0.1 ? escolha.swap(g) : escolha.openVote(g);
        else if (g.stage === 'voto') g = g.options.vote === 'secreta' ? escolha.answer(g, escolha.voter(g)!.id, pick(r, ['a', 'b'] as const), pick(r, ['a', 'b'] as const)) : escolha.hands(g, randInt(r, 0, n));
        else g = resaved(escolha.next(g));
      }
      checkEnd(g);
    });
  });
});
