import { describe, expect, it } from 'vitest';
import { buildSource } from '../../src/content';
import { BASE_IDS, BASE_MODES, MODE_IDS, MODES } from '../../src/engine/modes';
import { mixedCounts } from '../../src/engine/modes/misturadas';
import { possibleScenarios } from '../../src/engine/modes/misterioso';
import { factionSizes } from '../../src/engine/modes/faccoes';
import { drawModifiers, MODIFIERS } from '../../src/engine/modifiers';
import { matchProblem } from '../../src/engine/match';
import { OPTIONS, resolveOptions, visibleOptions } from '../../src/engine/options';
import { isHostile } from '../../src/engine/outcome';
import { seededRng } from '../../src/engine/rng';
import type { ModifierId } from '../../src/engine/types';
import { FAMILIES } from '../../src/games/families';
import { make, SOURCE } from './helpers';

const secretsOf = (m: ReturnType<typeof make>['match'], role: string) => m.seats.filter((s) => s.role === role).map((s) => s.secret);

describe('catálogo', () => {
  it('tem 14 modos de impostor, todos na coleção', () => {
    expect(MODE_IDS).toHaveLength(14);
    const shown = FAMILIES.flatMap((f) => f.games);
    for (const id of MODE_IDS) expect(shown, id).toContain(id);
  });

  it('toda configuração exibida existe e não é forçada', () => {
    for (const id of MODE_IDS) {
      const o = resolveOptions(id, undefined);
      for (const k of visibleOptions(id, o, 8)) {
        expect(OPTIONS[k], `${id}.${k}`).toBeDefined();
        expect(MODES[id].forced ?? {}).not.toHaveProperty(k);
      }
    }
  });
});

describe('distribuição por modo', () => {
  it('clássico: grupo com a mesma palavra, impostor sem nenhuma pista dela', () => {
    for (let seed = 0; seed < 200; seed++) {
      const { match: m } = make('classico', 7, {}, seed);
      const common = m.seats.filter((s) => s.role === 'comum');
      expect(new Set(common.map((s) => s.item))).toEqual(new Set([m.content.truth]));
      expect(m.seats.filter((s) => s.role === 'impostor')).toHaveLength(2);
      for (const s of secretsOf(m, 'impostor')) expect(JSON.stringify(s)).not.toContain(m.content.truth);
    }
  });

  it('impostores só se conhecem quando a opção está ligada', () => {
    const off = make('classico', 9, { impostors: 3 }).match;
    const on = make('classico', 9, { impostors: 3, impostorsKnow: true }).match;
    for (const s of secretsOf(off, 'impostor')) expect(s.note).not.toMatch(/Pessoa/);
    for (const s of on.seats.filter((x) => x.role === 'impostor')) {
      const others = on.seats.filter((x) => x.role === 'impostor' && x !== s);
      for (const o of others) expect(s.secret.note).toContain(o.player.name);
      expect(s.secret.note).not.toContain(s.player.name);
    }
  });

  it('quantidade sorteada varia de 1 até o escolhido; secreta e fixa não muda', () => {
    const run = (o: object) => {
      const seen = new Set<number>();
      for (let seed = 0; seed < 200; seed++) seen.add(make('classico', 12, { impostors: 4, ...o }, seed).match.seats.filter((s) => s.role === 'impostor').length);
      return [...seen].sort();
    };
    expect(run({ randomCount: true })).toEqual([1, 2, 3, 4]);
    expect(run({ secretCount: true })).toEqual([4]);
  });

  it('pista: cada nível entrega o que promete', () => {
    for (const clueLevel of ['vaga', 'media', 'especifica', 'categoria'] as const) {
      const { match: m } = make('pista', 5, { clueLevel }, 4);
      const word = SOURCE.words.find((w) => w.id === m.content.id)!;
      const expected = clueLevel === 'categoria' ? word.category : word.clues[clueLevel];
      expect(secretsOf(m, 'impostor')[0]!.main).toBe(expected);
    }
    expect(secretsOf(make('pista', 5, { clueLevel: 'nenhuma' }).match, 'impostor')[0]!.role).toBe('Você é o impostor');
  });

  it('invisível: a tela não diferencia ninguém além da palavra', () => {
    for (let seed = 0; seed < 200; seed++) {
      const { match: m } = make('invisivel', 6, {}, seed);
      expect(new Set(m.seats.map((s) => `${s.secret.role}${s.secret.kicker}${s.secret.note}`)).size).toBe(1);
      const odd = m.seats.filter((s) => s.role === 'impostor');
      expect(odd).toHaveLength(1);
      expect(odd[0]!.item).toBe(m.content.alt);
      expect(m.content.alt).not.toBe(m.content.truth);
    }
  });

  it('invisível avisado: o impostor sabe, mas não vê a palavra do grupo', () => {
    const { match: m } = make('invisivel', 6, { awareImpostor: true });
    const s = secretsOf(m, 'impostor')[0]!;
    expect(s.note).toMatch(/outra/);
    expect(JSON.stringify(s)).not.toContain(m.content.truth);
  });

  it('misturadas: três tipos ao mesmo tempo, com infiltrado idêntico ao comum', () => {
    const { match: m } = make('misturadas', 10, { infiltrators: 2, bluffers: 2 });
    expect(m.seats.filter((s) => s.role === 'infiltrado')).toHaveLength(2);
    expect(m.seats.filter((s) => s.role === 'blefador')).toHaveLength(2);
    expect(secretsOf(m, 'infiltrado')[0]!.note).toBe(secretsOf(m, 'comum')[0]!.note);
    expect(secretsOf(m, 'blefador')[0]!.role).toBe('Você é o blefador');
  });

  it('misturadas: quantidades impossíveis são ajustadas', () => {
    expect(mixedCounts(5, { infiltrators: 4, bluffers: 4 })).toEqual({ infiltrators: 2, bluffers: 0 });
    expect(mixedCounts(5, { infiltrators: 0, bluffers: 0 })).toEqual({ infiltrators: 1, bluffers: 0 });
    expect(matchProblem('misturadas', { source: SOURCE, optionsFor: (id) => resolveOptions(id, undefined) }, 4)).toMatch(/5/);
  });

  it('pergunta: mesmo formato, mesmo nome nas duas versões e nada que denuncie', () => {
    for (let seed = 0; seed < 300; seed++) {
      const { match: m } = make('pergunta', 5, {}, seed);
      expect(m.content.truth + m.content.alt).not.toContain('{');
      expect(new Set(m.seats.map((s) => `${s.secret.role}${s.secret.kicker}${s.secret.note}`)).size).toBe(1);
      expect(m.content.answerKind).toBeTruthy();
    }
  });

  it('local: funções vão só para quem conhece o lugar', () => {
    const { match: m } = make('local', 9, { placeRoles: true });
    const place = SOURCE.places.find((p) => p.id === m.content.id)!;
    for (const s of m.seats) {
      if (s.role === 'impostor') expect(JSON.stringify(s.secret)).not.toContain(place.place);
      else expect(place.roles.some((r) => s.secret.note.includes(r))).toBe(true);
    }
  });

  it('sabe demais: maioria só tem a pista, o impostor tem a resposta', () => {
    const { match: m } = make('sabedemais', 6);
    for (const s of m.seats.filter((x) => x.role === 'comum')) expect(JSON.stringify(s.secret)).not.toContain(m.content.truth);
    expect(secretsOf(m, 'sabichao')[0]!.main).toBe(m.content.truth);
  });

  it('mímica: três variantes para o impostor', () => {
    expect(secretsOf(make('mimica', 5, { mimicVariant: 'sem' }).match, 'impostor')[0]!.role).toBe('Você é o impostor');
    const clue = make('mimica', 5, { mimicVariant: 'pista' }).match;
    expect(secretsOf(clue, 'impostor')[0]!.main).toBe(SOURCE.actions.find((a) => a.id === clue.content.id)!.clue);
    const other = make('mimica', 5, { mimicVariant: 'diferente' }).match;
    expect(secretsOf(other, 'impostor')[0]!.main).toBe(other.content.alt);
    expect(new Set(other.seats.map((s) => `${s.secret.role}${s.secret.kicker}${s.secret.note}`)).size).toBe(1);
  });

  it('desenho: pista parcial só quando pedida', () => {
    expect(secretsOf(make('desenho', 5).match, 'impostor')[0]!.role).toBe('Você é o impostor');
    expect(secretsOf(make('desenho', 5, { drawClue: true }).match, 'impostor')[0]!.kicker).toMatch(/pista/);
  });

  it('história: premissas diferentes, com ou sem aviso', () => {
    const blind = make('historia', 5, { awareImpostor: false }).match;
    expect(new Set(blind.seats.map((s) => s.secret.note)).size).toBe(1);
    expect(new Set(make('historia', 5).match.seats.map((s) => s.secret.note)).size).toBe(2);
  });

  it('misterioso: cada cenário distribui como deveria', () => {
    const count = (s: string, n: number, seed: number) => {
      const { match: m } = make('misterioso', n, { scenarios: [s as never] }, seed);
      expect(m.scenario).toBe(s);
      expect(new Set(m.seats.map((x) => `${x.secret.role}${x.secret.kicker}${x.secret.note}`)).size).toBe(1);
      return { odd: m.seats.filter((x) => x.role === 'impostor').length, words: new Set(m.seats.map((x) => x.item)).size };
    };
    for (let seed = 0; seed < 60; seed++) {
      expect(count('nenhum', 6, seed)).toEqual({ odd: 0, words: 1 });
      expect(count('um', 6, seed)).toEqual({ odd: 1, words: 2 });
      expect(count('dois', 6, seed)).toEqual({ odd: 2, words: 2 });
      expect(count('varios', 9, seed).odd).toBeGreaterThanOrEqual(3);
      expect(count('todos', 24, seed)).toEqual({ odd: 24, words: 24 });
    }
  });

  it('misterioso: cenários impossíveis para o grupo saem do sorteio', () => {
    const all = { scenarios: ['nenhum', 'um', 'dois', 'varios', 'todos'] as never };
    expect(possibleScenarios(SOURCE, all, 3)).toEqual(['nenhum', 'um', 'todos']);
    const tiny = buildSource(['c'], [{ id: 'c', name: 'C', words: [{ id: '1', word: 'A', alt: 'B' }] }], false);
    expect(possibleScenarios(tiny, all, 5)).not.toContain('todos');
  });

  it('facções: dois lados com pelo menos duas pessoas', () => {
    for (let n = 4; n <= 24; n++)
      for (const split of ['equilibrado', 'assimetrico'] as const)
        for (const coin of [0, 0.9]) {
          const [a, b] = factionSizes(n, split, coin);
          expect(a + b).toBe(n);
          expect(Math.min(a, b)).toBeGreaterThanOrEqual(2);
        }
    const { match: m } = make('faccoes', 9, { factionSplit: 'assimetrico' });
    expect(new Set(m.seats.map((s) => `${s.secret.role}${s.secret.kicker}${s.secret.note}`)).size).toBe(1);
    expect(m.seats.some((s) => isHostile(s.role))).toBe(false);
  });
});

describe('caos e roleta', () => {
  it('nunca combina regras em conflito', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 3000; i++) {
      const mode = BASE_MODES[BASE_IDS[i % BASE_IDS.length]!];
      const mods = drawModifiers(rng, mode.modifiers, 3);
      for (const a of mods) {
        expect(mode.modifiers).toContain(a);
        for (const b of mods) if (a !== b) expect(MODIFIERS[a].conflicts, `${a} x ${b}`).not.toContain(b);
      }
    }
  });

  it('a intensidade define quantas regras entram', () => {
    for (const [chaosIntensity, n] of [['leve', 1], ['moderada', 2], ['caotica', 3]] as const)
      for (let seed = 0; seed < 100; seed++) {
        const { match: m } = make('caos', 6, { chaosIntensity }, seed);
        expect(m.modifiers).toHaveLength(n);
        expect(m.modeId).toBe('caos');
      }
  });

  it('a dica proibida é genérica e nunca é a palavra secreta', () => {
    for (let seed = 0; seed < 400; seed++) {
      const { match: m } = make('caos', 6, { chaosIntensity: 'caotica', chaosBases: ['classico', 'invisivel'] }, seed);
      if (!m.modifiers.includes('dicaProibida')) continue;
      expect(m.content.forbidden).toBeTruthy();
      expect([m.content.truth.toLowerCase(), m.content.alt.toLowerCase()]).not.toContain(m.content.forbidden!.toLowerCase());
    }
  });

  it('modificadores impõem suas configurações', () => {
    const find = (id: ModifierId) => {
      for (let seed = 0; seed < 500; seed++) {
        const { match } = make('caos', 6, { chaosIntensity: 'leve', chaosBases: ['classico'] }, seed);
        if (match.modifiers[0] === id) return match;
      }
      throw new Error(id);
    };
    expect(find('tresSegundos').options).toMatchObject({ guided: true, turnTimer: 3 });
    expect(find('acusacaoFinal').options).toMatchObject({ format: 'unica', laps: 3 });
    expect(find('ordemMaluca').options.laps).toBeGreaterThanOrEqual(2);
  });

  it('roleta: só sorteia modos marcados e nunca repete o anterior', () => {
    let last: string | null = null;
    for (let seed = 0; seed < 300; seed++) {
      const { match: m } = make('roleta', 4, { rouletteModes: ['classico', 'misturadas', 'pergunta', 'caos'] }, seed, { lastMode: last as never });
      expect(m.modeId).not.toBe(last);
      expect(['classico', 'pergunta', 'caos']).toContain(m.modeId); // misturadas exige 5
      expect(m.viaRoulette).toBe(true);
      last = m.modeId;
    }
  });
});

describe('compatibilidade de conteúdo', () => {
  const custom = buildSource(['c'], [{ id: 'c', name: 'C', words: [{ id: '1', word: 'Só palavra' }, { id: '2', word: 'Com pista', clue: 'x' }, { id: '3', word: 'Com par', alt: 'Par' }] }], false);
  const run = (mode: 'classico' | 'pista' | 'invisivel') => new Set(Array.from({ length: 60 }, (_, seed) => make(mode, 4, {}, seed, { source: custom }).match.content.id));

  it('cada modo só usa palavras que servem para ele', () => {
    expect(run('classico').size).toBe(3);
    expect(run('pista')).toEqual(new Set(['c/2']));
    expect(run('invisivel')).toEqual(new Set(['c/3']));
  });

  it('sem palavra compatível, a partida é recusada com explicação', () => {
    const empty = buildSource([], [], false);
    const optionsFor = (id: never) => resolveOptions(id, undefined);
    expect(matchProblem('classico', { source: empty, optionsFor: optionsFor as never }, 5)).toMatch(/categorias/);
    expect(() => make('invisivel', 5, {}, 1, { source: empty })).toThrow(/categorias/);
    expect(matchProblem('classico', { source: SOURCE, optionsFor: optionsFor as never }, 2)).toMatch(/3/);
    expect(matchProblem('classico', { source: SOURCE, optionsFor: optionsFor as never }, 25)).toMatch(/24/);
  });
});
