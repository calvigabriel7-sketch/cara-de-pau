import { describe, expect, it } from 'vitest';
import { ACTIONS, ADULT_CATEGORY, BUILTIN_CATEGORIES, buildSource, DRAWINGS, PLACES, QUESTIONS, STORIES, THEMES, WORDS } from '../../src/content';
import { exportCategories, importCategories, parseWordLines } from '../../src/content/custom';

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const unique = (list: string[]) => {
  const seen = new Set<string>();
  return list.filter((x) => (seen.has(norm(x)) ? true : (seen.add(norm(x)), false)));
};

describe('banco de palavras', () => {
  it('tem mais de mil palavras distintas sem contar a categoria adulta', () => {
    expect(WORDS.filter((w) => !w.adult).length).toBeGreaterThanOrEqual(1300);
    expect(unique(WORDS.map((w) => w.word))).toEqual([]);
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
  });

  it('toda categoria tem volume e as três dificuldades', () => {
    for (const c of BUILTIN_CATEGORIES) {
      const words = WORDS.filter((w) => w.categoryId === c.id);
      expect(words.length, c.name).toBeGreaterThanOrEqual(40);
      expect(new Set(words.map((w) => w.difficulty)).size, c.name).toBe(3);
      expect(words[0]!.forbidden.length, c.name).toBeGreaterThanOrEqual(3);
    }
  });

  it('o par nunca é igual à palavra', () => {
    for (const w of WORDS) expect(norm(w.alt!), w.word).not.toBe(norm(w.word));
  });

  it('nenhuma pista contém a própria palavra', () => {
    const leaks = WORDS.flatMap((w) => {
      const roots = norm(w.word).split(/[^a-z0-9]+/).filter((x) => x.length > 4).map((x) => x.slice(0, 5));
      return Object.values(w.clues).filter((c) => norm(c!).split(/[^a-z0-9]+/).some((x) => roots.includes(x.slice(0, 5)))).map((c) => `${w.word}: ${c}`);
    });
    expect(leaks).toEqual([]);
  });

  it('a categoria adulta fica de fora sem liberação, mesmo selecionada', () => {
    expect(buildSource([ADULT_CATEGORY], [], false).words).toEqual([]);
    expect(buildSource([ADULT_CATEGORY], [], true).words.length).toBeGreaterThan(30);
    expect(buildSource([], [], false).questions.some((q) => q.adult)).toBe(false);
  });
});

describe('outros conteúdos', () => {
  it('perguntas: 200 pares ou mais, sem repetição entre lados', () => {
    expect(QUESTIONS.filter((q) => !q.adult).length).toBeGreaterThanOrEqual(200);
    expect(unique(QUESTIONS.flatMap((q) => [q.main, q.alt]))).toEqual([]);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.kind))).toEqual(new Set(['numero', 'nota', 'jogador', 'texto']));
  });

  it('perguntas com nome usam o marcador certo', () => {
    for (const q of QUESTIONS) for (const t of [q.main, q.alt]) expect(t.replaceAll('{jogador}', '')).not.toMatch(/[{}]/);
  });

  it('100 lugares ou mais, cada um com sete funções distintas', () => {
    expect(PLACES.length).toBeGreaterThanOrEqual(100);
    expect(unique(PLACES.map((p) => p.place))).toEqual([]);
    for (const p of PLACES) expect(new Set(p.roles).size, p.place).toBe(7);
  });

  it('100 histórias ou mais em todos os gêneros', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(100);
    expect(unique(STORIES.flatMap((s) => [s.main, s.alt]))).toEqual([]);
    expect(new Set(STORIES.map((s) => s.genre)).size).toBeGreaterThanOrEqual(8);
  });

  it('mímica, desenho e pistas sem repetição', () => {
    for (const list of [ACTIONS, DRAWINGS]) {
      expect(list.length).toBeGreaterThanOrEqual(150);
      expect(unique(list.map((a) => a.text))).toEqual([]);
      for (const a of list) expect(norm(a.alt), a.text).not.toBe(norm(a.text));
    }
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
    expect(new Set(THEMES.map((t) => t.clue)).size).toBeGreaterThanOrEqual(100);
  });
});

describe('categorias personalizadas', () => {
  const cat = { id: 'custom-1', name: 'Turma', words: [{ id: 'a', word: 'Kombi do Beto', clue: 'Quebrou na serra', alt: 'Fusca da Ana' }, { id: 'b', word: 'Sítio' }] };

  it('exporta e importa sem perder nada', () => {
    const [back] = importCategories(exportCategories([cat]));
    expect(back!.name).toBe('Turma');
    expect(back!.words.map(({ id: _, ...w }) => w)).toEqual(cat.words.map(({ id: _, ...w }) => w));
  });

  it('recusa arquivos estranhos com mensagem clara', () => {
    expect(() => importCategories('{oi')).toThrow('JSON');
    expect(() => importCategories('{"a":1}')).toThrow('exportação');
    expect(() => importCategories('{"formato":"categorias-personalizadas","categorias":[{"nome":1}]}')).toThrow('Nenhuma');
  });

  it('entra no sorteio em qualquer dificuldade', () => {
    expect(buildSource(['custom-1'], [cat], false).words.map((w) => w.word)).toEqual(['Kombi do Beto', 'Sítio']);
  });

  it('lê palavras em lote', () => {
    expect(parseWordLines('um, dois\ntrês;').map((w) => w.word)).toEqual(['um', 'dois', 'três']);
    expect(parseWordLines('Kombi | quebrou, de novo | Fusca')).toEqual([{ word: 'Kombi', clue: 'quebrou, de novo', alt: 'Fusca' }]);
  });
});
