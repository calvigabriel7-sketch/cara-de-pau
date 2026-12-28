import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../../src/games/sabendo/bank';
import { parseBank, questionId } from '../../src/games/sabendo/bank/parse';
import { PACKS } from '../../src/games/sabendo/card';
import { problem } from '../../src/games/sabendo/engine';
import { flaw, fromFile, fromOwn, LIMITS, ownCat, ownCats, OWN_KIND, pack, toFile, unpack, type OwnQuestion } from '../../src/games/sabendo/own';
import { LEVELS } from '../../src/games/sabendo/types';
import { seededRng } from '../../src/engine/rng';
import type { CustomItem } from '../../src/games/types';
import { playOut, quiz } from './sabendo-kit';

const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
const wrong = (test: (q: (typeof QUESTIONS)[number]) => boolean) => QUESTIONS.filter(test).map((q) => `${q.cat}: ${q.text}`);

describe('banco de perguntas', () => {
  it('tem mais de 2.000, todas diferentes, com identificador próprio', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(2000);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => plain(q.text))).size).toBe(QUESTIONS.length);
  });

  it('cobre as 24 categorias, cada uma com os quatro níveis', () => {
    expect(PACKS).toHaveLength(24);
    expect(new Set(QUESTIONS.map((q) => q.cat))).toEqual(new Set(PACKS.map((p) => p.id)));
    for (const { id } of PACKS) {
      const mine = QUESTIONS.filter((q) => q.cat === id);
      expect(mine.length, id).toBeGreaterThanOrEqual(70);
      for (const level of LEVELS) expect(mine.filter((q) => q.level === level).length, `${id} ${level}`).toBeGreaterThanOrEqual(5);
    }
  });

  it('nenhum nível domina o banco', () => {
    for (const level of LEVELS) {
      const share = QUESTIONS.filter((q) => q.level === level).length / QUESTIONS.length;
      expect(share, level).toBeGreaterThan(0.1);
      expect(share, level).toBeLessThan(0.4);
    }
  });

  it('quatro respostas diferentes, com explicação, no tamanho que cabe na tela', () => {
    expect(wrong((q) => q.options.length !== 4 || new Set(q.options.map((o) => o.toLowerCase().replace(/\s+/g, ' ').trim())).size !== 4)).toEqual([]);
    expect(wrong((q) => !q.why || q.why.length > LIMITS.why)).toEqual([]);
    expect(wrong((q) => q.text.length > 130 || q.options.some((o) => !o || o.length > LIMITS.option))).toEqual([]);
    expect(wrong((q) => !/[?.!:"]$/.test(q.text))).toEqual([]);
  });

  it('o enunciado não entrega a resposta', () => {
    // Só vale quando a certa aparece no enunciado e nenhuma das erradas aparece. Nas engraçadas, essa é justamente a pegadinha.
    const inside = (text: string, o: string) => plain(o).length > 3 && ` ${plain(text)} `.includes(` ${plain(o)} `);
    expect(wrong((q) => q.cat !== 'engracadas' && inside(q.text, q.options[0]) && !q.options.slice(1).some((o) => inside(q.text, o)))).toEqual([]);
  });

  it('a resposta certa não é sempre a mais comprida', () => {
    const longest = QUESTIONS.filter((q) => q.options.slice(1).every((o) => o.length < q.options[0].length)).length;
    expect(longest / QUESTIONS.length).toBeLessThan(0.4);
  });

  it('nada que envelhece: sem "atual", "hoje em dia" nem recorde sem data', () => {
    expect(wrong((q) => /\b(atual|atualmente|hoje em dia|no momento|neste ano|este ano|recentemente|recente)\b/i.test(q.text))).toEqual([]);
    expect(wrong((q) => /\brecorde\b/i.test(q.text) && !/\d{4}/.test(q.text))).toEqual([]);
    // As que dependem da época dizem qual é.
    expect(wrong((q) => !!q.check.dated && !/\d{4}|século|anos \d/i.test(q.text))).toEqual([]);
  });

  it('o identificador nasce do texto e linha torta é acusada', () => {
    expect(questionId('Quem descobriu?')).toBe(questionId('quem  DESCOBRIU'));
    expect(parseBank('> x\nf|A?|1|2|3|4|porque|fonte')[0]).toMatchObject({ cat: 'x', level: 'facil', check: { by: 'fonte' } });
    for (const bad of ['f|A?|1|2|3|4|p', '> x\nz|A?|1|2|3|4|p', '> x\nf|A?|1|2|3|4', '> x\nf|A?|1|2|3|4|p|oi']) expect(() => parseBank(bad)).toThrow(/Linha inválida/);
  });
});

const beto: OwnQuestion = { text: 'Quem dormiu no churrasco?', options: ['Beto', 'Ana', 'Caio', 'Duda'], cat: ownCat('Família'), catName: 'Família', level: 'facil', why: 'Foi em 2019.' };
const item = (q: OwnQuestion, id: string): CustomItem => ({ id, kind: OWN_KIND, text: pack(q) });
const many = (n: number, cat = 'Família') => Array.from({ length: n }, (_, i) => item({ ...beto, text: `Pergunta número ${i + 1}?`, cat: ownCat(cat), catName: cat }, `x${i}`));

describe('perguntas da turma', () => {
  it('só entra completa, e cada falta tem um motivo', () => {
    expect(flaw(beto)).toBeNull();
    const cases: [Partial<OwnQuestion>, RegExp][] = [
      [{ text: ' ' }, /Escreva/], [{ text: 'x'.repeat(200) }, /passou/], [{ options: ['Beto', '', 'Caio', 'Duda'] }, /quatro/], [{ options: ['Beto', 'beto ', 'Caio', 'Duda'] }, /iguais/],
      [{ cat: '' }, /categoria/], [{ cat: 'own-' }, /categoria/], [{ level: 'x' as never }, /dificuldade/], [{ why: 'x'.repeat(300) }, /explicação/],
    ];
    for (const [patch, why] of cases) expect(flaw({ ...beto, ...patch })).toMatch(why);
  });

  it('guarda e lê de volta igual; lixo é ignorado', () => {
    expect(unpack(pack({ ...beto, text: '  Quem   dormiu no churrasco? ' }))).toEqual(beto);
    for (const junk of ['', '{', '[]', '{"text":1}', 'null']) expect(unpack(junk)).toBeNull();
    expect(fromOwn([item(beto, 'a'), { id: 'b', kind: OWN_KIND, text: 'lixo' }])).toMatchObject([{ id: 't-a', cat: 'own-familia', catName: 'Família', check: { by: 'turma' } }]);
  });

  it('categorias da turma, sem repetir por acento ou maiúscula', () => {
    expect(ownCat('FAMÍLIA ')).toBe(ownCat('familia'));
    expect(ownCats([...many(3), item({ ...beto, cat: 'futebol', catName: 'Futebol' }, 'z')])).toEqual([{ id: 'own-familia', name: 'Família', count: 3 }]);
  });

  it('exporta e importa sem perder nada', () => {
    const { good, bad } = fromFile(toFile([item(beto, 'a'), ...many(2)]));
    expect(bad).toBe(0);
    expect(good).toHaveLength(3);
    expect(good[0]).toEqual(beto);
    // O arquivo leva só as perguntas: nada de nome de jogador nem identificador do aparelho.
    expect(Object.keys(JSON.parse(toFile([item(beto, 'a')])).perguntas[0]).sort()).toEqual(['cat', 'catName', 'level', 'options', 'text', 'why']);
  });

  it('lista em texto, com ponto e vírgula ou colada de planilha', () => {
    const { good, bad } = fromFile('Quem chegou?;Beto;Ana;Caio;Duda;Festa;difícil;Atrasou\nQuem saiu cedo?\tAna\tBeto\tCaio\tDuda\nfaltou coisa;A;B\n');
    expect(bad).toBe(1);
    expect(good).toMatchObject([{ catName: 'Festa', level: 'dificil', why: 'Atrasou' }, { options: ['Ana', 'Beto', 'Caio', 'Duda'], catName: 'Da turma', level: 'medio' }]);
    expect(fromFile('{"oi":1}')).toEqual({ good: [], bad: 0 });
    expect(fromFile('{quebrado')).toEqual({ good: [], bad: 1 });
  });

  it('só com a categoria da turma, só saem perguntas dela', () => {
    const { trace } = playOut(quiz('classico', 3, { packs: [ownCat('Família')], rounds: 3, difficulty: 'misturado' }, 2, { custom: many(12) }), seededRng(2));
    for (const q of trace.questions) expect(q.cat).toBe('own-familia');
    const few = { ...quiz('classico', 3, {}, 2) };
    expect(problem({ options: { ...few.options, packs: ['own-familia'] }, custom: many(3), adult: false, players: few.players })).toMatch(/Só há 3 perguntas/);
  });

  it('com muitas da turma, a partida guarda no máximo 200, começando pelas inéditas', () => {
    const custom = many(450);
    const recent = custom.slice(0, 300).map((x) => `t-${x.id}`);
    const g = quiz('classico', 3, { packs: ['da-turma', ownCat('Família')] }, 2, { custom, recent });
    expect(g.own).toHaveLength(200);
    expect(g.own.filter((q) => !recent.includes(q.id))).toHaveLength(150);
    expect(JSON.stringify(g).length).toBeLessThan(200_000);
  });
});
