import { beforeEach, describe, expect, it, vi } from 'vitest';

class MemoryStorage {
  data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
}
const storage = new MemoryStorage();
vi.stubGlobal('localStorage', storage);

const { runMigrations } = await import('../../src/store/storage');
const { useRoster, splitNames } = await import('../../src/store/roster');
const { useSettings, optionsFor } = await import('../../src/store/settings');
const { useWords } = await import('../../src/store/words');
const { useRecords } = await import('../../src/store/records');
const { useMatch, startProblem, supply } = await import('../../src/store/match');
const { closeCount, countVote, decideAloud, begin, seen, openVote, proceed } = await import('../../src/engine/match');
const { parseChangelog } = await import('../../src/pwa/changelog');

const saved = (name: string) => JSON.parse(storage.getItem(`cdp:${name}`)!) as { state: Record<string, unknown>; version: number };

beforeEach(() => useRoster.setState({ players: [], groups: [], known: [] }));

describe('migração de dados', () => {
  it('aplica as etapas em ordem, só as que faltam', () => {
    const steps = { 2: (s: object) => ({ ...s, a: 1 }), 3: (s: object) => ({ ...s, b: (s as { a: number }).a + 1 }) };
    expect(runMigrations({ x: 0 }, 1, 3, steps)).toEqual({ x: 0, a: 1, b: 2 });
    expect(runMigrations({ x: 0, a: 5 }, 2, 3, steps)).toEqual({ x: 0, a: 5, b: 6 });
    expect(runMigrations({ x: 0 }, 3, 3, steps)).toEqual({ x: 0 });
    expect(runMigrations(null, 0, 1, {})).toEqual({});
  });

  it('dados ilegíveis não derrubam o app e ficam guardados à parte', async () => {
    const { safeStorage } = await import('../../src/store/storage');
    storage.setItem('cdp:x', '{quebrado');
    expect(safeStorage.getItem('cdp:x')).toBeNull();
    expect(storage.getItem('cdp:x:ilegivel')).toBe('{quebrado');
  });
});

describe('turma', () => {
  it('separa vários nomes de uma vez', () => expect(splitNames('Ana, Beto\nCaio;; Duda ')).toEqual(['Ana', 'Beto', 'Caio', 'Duda']));

  it('ignora repetidos (com ou sem acento) e respeita o limite de 24', () => {
    const r = useRoster.getState().add('João, joao, Ana');
    expect(r).toMatchObject({ added: 2, repeated: ['joao'] });
    expect(useRoster.getState().add(Array.from({ length: 30 }, (_, i) => `N${i}`).join(',')).full).toBe(true);
    expect(useRoster.getState().players).toHaveLength(24);
    expect(new Set(useRoster.getState().players.map((p) => p.avatar)).size).toBe(24);
  });

  it('quem volta mantém a mesma ficha', () => {
    const r = useRoster.getState();
    r.add('Ana');
    const id = useRoster.getState().players[0]!.id;
    r.remove(id);
    r.add('ana');
    expect(useRoster.getState().players[0]!.id).toBe(id);
  });

  it('salva, recupera e reordena grupos', () => {
    const r = useRoster.getState();
    r.add('Ana, Beto, Caio');
    r.saveGroup('Praia');
    r.move(useRoster.getState().players[2]!.id, 0);
    expect(useRoster.getState().players.map((p) => p.name)).toEqual(['Caio', 'Ana', 'Beto']);
    r.clear();
    r.loadGroup(useRoster.getState().groups[0]!.id);
    expect(useRoster.getState().players.map((p) => p.name)).toEqual(['Ana', 'Beto', 'Caio']);
    expect(saved('turma').state.groups).toHaveLength(1);
  });

  it('não deixa dois com o mesmo nome', () => {
    const r = useRoster.getState();
    r.add('Ana, Beto');
    expect(r.rename(useRoster.getState().players[1]!.id, 'ANA')).toBe(false);
  });
});

describe('configurações', () => {
  it('preferência da roda vale em todos os modos; a do modo fica nele', () => {
    const s = useSettings.getState();
    s.setOption('classico', 'voting', 'digital');
    s.setOption('classico', 'laps', 3);
    expect(optionsFor('pista')).toMatchObject({ voting: 'digital', laps: 1 });
    expect(optionsFor('classico').laps).toBe(3);
    s.resetOptions('classico');
  });

  it('conteúdo adulto começa desligado', () => {
    expect(useSettings.getState().adult).toBe(false);
    expect(useSettings.getState().categories).not.toContain('adulto');
  });
});

describe('categorias da turma', () => {
  it('cria, edita, exporta, apaga e importa de volta', () => {
    const w = useWords.getState();
    const id = w.create('Piadas');
    expect(w.addWords(id, 'Kombi, Tia Neide, kombi')).toBe(2);
    expect(useSettings.getState().categories).toContain(id);
    const json = useWords.getState().exportJson();
    w.remove(id);
    expect(useWords.getState().categories).toHaveLength(0);
    expect(useWords.getState().importJson(json)).toBe(1);
    expect(useWords.getState().categories[0]!.words).toHaveLength(2);
  });
});

describe('partida', () => {
  it('é salva a cada passo e grava o resultado uma única vez', () => {
    useRoster.getState().add('Ana, Beto, Caio');
    expect(startProblem('classico', 3)).toBeNull();
    const g = () => useMatch.getState();
    g().start('classico');
    g().play(begin);
    expect((saved('partida').state.match as { stage: string }).stage).toBe('revelacao');
    for (let i = 0; i < 3; i++) g().play((m) => seen(m));
    g().play(openVote);
    const bad = g().match!.seats.find((s) => s.role === 'impostor')!.player.id;
    g().play((m) => decideAloud(m, [bad]));
    g().play((m) => proceed(m, Math.random, Date.now()));
    expect(g().match!.stage).toBe('resultado');
    g().play((m) => ({ ...m }));
    const r = useRecords.getState();
    expect(r.session!.matches).toBe(1);
    expect(r.history).toHaveLength(1);
    expect(Object.values(r.session!.points).map((p) => p.points).sort()).toEqual([0, 2, 2]);
    g().again();
    expect(g().match).toMatchObject({ stage: 'revelacao', modeId: 'classico', number: 2 });
    expect(g().match!.content.id).not.toBe(r.recent.at(-2));
  });

  it('guarda os votos somados e lembra das perguntas de todas as rodadas', () => {
    useRoster.getState().add('Ana, Beto, Caio, Duda, Enzo, Fabi');
    useSettings.getState().setOption('pergunta', 'format', 'eliminacao');
    const g = () => useMatch.getState();
    g().start('pergunta');
    const first = g().match!.content.id;
    g().play(begin);
    while (g().match!.stage === 'revelacao') g().play((m) => seen(m, '7'));
    g().play(openVote);
    const good = g().match!.seats.find((s) => s.role === 'comum')!.player.id;
    g().play((m) => countVote(m, good, 1));
    expect((saved('partida').state.match as { vote: { counts: object } }).vote.counts).toEqual({ [good]: 1 });
    g().play(closeCount);
    g().play((m) => proceed(m, Math.random, Date.now(), supply()));
    expect(g().match).toMatchObject({ stage: 'revelacao', round: 2 });
    expect(g().match!.content.id).not.toBe(first);
    expect(useRecords.getState().recent.slice(-2)).toEqual([first, g().match!.content.id]);
  });
});

it('lê as novidades do changelog', () => {
  expect(parseChangelog('# x\n\n## [1.2.0] - 2026-01-02\n\n- a\n- b\n\n## [1.0.0]\n- c\n')).toEqual([
    { version: '1.2.0', date: '2026-01-02', items: ['a', 'b'] },
    { version: '1.0.0', date: '', items: ['c'] },
  ]);
});
