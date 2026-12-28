import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SabendoState } from '../../src/games/sabendo/types';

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
const { useSettings, modeOptions, gameOptions, chosenVariant, saveKey, nowPlaying } = await import('../../src/store/settings');
const { useWords } = await import('../../src/store/words');
const { useRecords } = await import('../../src/store/records');
const { useMatch, startProblem, supply } = await import('../../src/store/match');
const { closeCount, countVote, decideAloud, begin, seen, openVote, proceed } = await import('../../src/engine/match');
const seenCard = (m: Parameters<typeof seen>[0]) => seen(m);
const { useGame, gameProblem } = await import('../../src/store/game');
const { useOwn, ownItems } = await import('../../src/store/own');
const { startPlay, playProblem, clearTable } = await import('../../src/store/table');
const eununca = await import('../../src/games/eununca/engine');
const duvido = await import('../../src/games/duvido/engine');
const provavel = await import('../../src/games/provavel/engine');
const sabendo = await import('../../src/games/sabendo/engine');
const { quizRate } = await import('../../src/engine/stats');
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
  it('cada jogo guarda as próprias escolhas, e voltar ao padrão só mexe nele', () => {
    const s = useSettings.getState();
    s.setOption('classico', 'voting', 'digital');
    s.setOption('classico', 'laps', 3);
    s.setOption('duvido', 'time', 15);
    expect(modeOptions('classico')).toMatchObject({ voting: 'digital', laps: 3 });
    expect(modeOptions('pista')).toMatchObject({ voting: 'contagem', laps: 1 });
    s.setOptions('classico', {});
    expect(modeOptions('classico')).toMatchObject({ voting: 'contagem', laps: 1 });
    expect(gameOptions('duvido')).toMatchObject({ time: 15, lives: 1 });
    s.setOptions('duvido', {});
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

describe('jogos novos na mesa', () => {
  const crew = (names: string) => { clearTable(); useRoster.setState({ players: [], groupId: null }); useRoster.getState().add(names); };
  const g = () => useGame.getState();
  const ids = () => useRoster.getState().players.map((p) => p.id);
  /** Um Duvido! inteiro: quem duvida sempre ganha. */
  const duel = async () => {
    await startPlay('duvido');
    while (!g().game!.outcome) {
      g().play((x) => duvido.bid(x as never, duvido.minBid(x as never)));
      g().play((x) => duvido.doubt(x as never));
      g().play((x) => duvido.go(x as never, 0));
      g().play((x) => duvido.giveUp(x as never));
      g().play((x) => duvido.settle(x as never, Math.random));
    }
    return g().game!;
  };

  it('uma mesa só: começar um jogo encerra o outro', async () => {
    crew('Ana, Beto, Caio');
    expect(await startPlay('classico')).toEqual({ name: 'partida' });
    expect(await startPlay('duvido')).toEqual({ name: 'jogo' });
    expect(useMatch.getState().match).toBeNull();
    await startPlay('pista');
    expect(g().game).toBeNull();
  });

  it('gente de menos ou de mais: explica e não começa', async () => {
    crew('Ana, Beto');
    expect(playProblem('cidade')).toMatch(/pelo menos 5/);
    await expect(startPlay('cidade')).rejects.toThrow(/5 pessoas/);
    expect(g().game).toBeNull();
    expect(gameProblem('duvido', 99)).toMatch(/até/);
  });

  it('fica salvo a cada jogada e volta igual', async () => {
    crew('Ana, Beto, Caio');
    await startPlay('duvido');
    g().play((x) => duvido.bid(x as never, 4));
    expect(saved('jogo').state.game).toEqual(JSON.parse(JSON.stringify(g().game)));
    await useGame.persist.rehydrate();
    expect(duvido.lastBid(g().game as never)).toMatchObject({ n: 4 });
  });

  it('o resultado entra uma vez só no placar, no pódio e no histórico', async () => {
    useRecords.getState().resetStats();
    useRecords.getState().clearRecent();
    crew('Ana, Beto, Caio, Duda');
    const end = await duel();
    g().play((x) => ({ ...x }));
    const r = useRecords.getState();
    expect(r.history).toHaveLength(1);
    expect(r.history[0]).toMatchObject({ mode: 'duvido', players: 4 });
    expect(r.session!.matches).toBe(1);
    const [first, second, third, last] = end.outcome!.ranking.flat() as [string, string, string, string];
    expect([first, second, third, last].map((id) => r.session!.points[id]!.points)).toEqual([3, 2, 1, 0]);
    expect(r.stats[first]).toMatchObject({ matches: 1, wins: 1, by: { duvido: { played: 1, won: 1 } } });
    expect(r.stats[last]).toMatchObject({ matches: 1, wins: 0 });
    expect(r.seen.duvido!.length).toBe(end.used.length);
  });

  it('jogo sem disputa conta presença, mas não dá ponto nem quebra a sequência', async () => {
    crew('Ana, Beto, Caio');
    await duel();
    const streak = () => ids().map((id) => useRecords.getState().stats[id]!.streak);
    const before = streak();
    useSettings.getState().setOptions('provavel', { rounds: 5 });
    await startPlay('provavel');
    g().play((x) => provavel.finish(x as never));
    expect(before.sort()).toEqual([0, 0, 1]);
    expect(streak().sort()).toEqual(before);
    expect(useRecords.getState().stats[ids()[0]!]!.matches).toBe(2);
    expect(useRecords.getState().history[0]!.winners).toEqual([]);
  });

  it('o que já saiu demora a voltar', async () => {
    crew('Ana, Beto, Caio');
    useSettings.getState().setOptions('eununca', { style: 'livre', rounds: 10 });
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      await startPlay('eununca');
      while (!g().game!.outcome) g().play((x) => eununca.confess(x as never, []));
      for (const id of g().game!.used) { expect(seen.has(id)).toBe(false); seen.add(id); }
    }
    expect(seen.size).toBeGreaterThanOrEqual(50);
  });

  it('campeonato soma jogos diferentes e fecha sozinho na última partida', async () => {
    crew('Ana, Beto, Caio, Duda');
    useRecords.getState().startCup('  Verão  ', 2, 10);
    await duel();
    expect(useRecords.getState().cup).toMatchObject({ name: 'Verão', matches: 1 });
    await startPlay('classico');
    const m = () => useMatch.getState();
    m().play(begin);
    while (m().match!.stage === 'revelacao') m().play((x) => seenCard(x));
    m().play(openVote);
    m().play((x) => decideAloud(x, [x.seats.find((s) => s.role === 'impostor')!.player.id]));
    m().play((x) => proceed(x, Math.random, 0));
    const r = useRecords.getState();
    expect(r.cup).toBeNull();
    expect(r.pastCups[0]).toMatchObject({ name: 'Verão', matches: 2 });
    expect(r.pastCups[0]!.endedAt).toBeTruthy();
    expect(Object.values(r.pastCups[0]!.points).reduce((a, p) => a + p.points, 0)).toBe(6 + 6);
    await duel();
    expect(useRecords.getState().pastCups[0]!.matches).toBe(2);
  });

  it('encerrar campeonato vazio não deixa rastro', () => {
    const n = useRecords.getState().pastCups.length;
    useRecords.getState().startCup('', 0, 1);
    expect(useRecords.getState().cup!.name).toBe('Campeonato');
    useRecords.getState().endCup(2);
    expect(useRecords.getState()).toMatchObject({ cup: null });
    expect(useRecords.getState().pastCups).toHaveLength(n);
  });

  it('cada turma salva tem o próprio placar', async () => {
    crew('Ana, Beto, Caio');
    useRoster.getState().saveGroup('Praia');
    const beach = useRoster.getState().groupId!;
    await duel();
    await duel();
    crew('Ana, Duda, Enzo');
    useRoster.getState().saveGroup('Trabalho');
    await duel();
    const { crews, history } = useRecords.getState();
    expect(crews[beach]).toMatchObject({ name: 'Praia', matches: 2, games: { duvido: 2 } });
    expect(Object.values(crews[beach]!.points).map((p) => p.name).sort()).toEqual(['Ana', 'Beto', 'Caio']);
    expect(history[0]!.crew).toBe('Trabalho');
    // Turma sem nome não entra na conta de ninguém.
    crew('Ana, Beto, Caio');
    await duel();
    expect(useRecords.getState().crews[beach]!.matches).toBe(2);
    expect(useRecords.getState().history[0]!.crew).toBeUndefined();
  });
});

describe('Tá Sabendo?', () => {
  const g = () => useGame.getState();
  const crew = (names: string) => { clearTable(); useRoster.setState({ players: [], groupId: null }); useRoster.getState().add(names); };
  /** Joga até o fim: o primeiro da ordem acerta tudo, os outros erram. */
  const finish = () => {
    let now = 1000;
    for (let i = 0; i < 500 && !g().game!.outcome; i++) {
      now += 2000;
      g().play((x) => {
        const s = x as SabendoState;
        if (s.stage === 'vez' || s.stage === 'chave') return sabendo.begin(s, now);
        if (s.stage === 'pergunta') return sabendo.answer(s, s.q!.by === s.order[0] ? s.q!.right : (s.q!.right + 1) % 4, now);
        return sabendo.moveOn(s);
      });
    }
    return g().game!;
  };

  it('cada modalidade guarda as próprias escolhas, e trocar não perde nada', () => {
    const s = useSettings.getState();
    s.setOptions('sabendo', {});
    expect(chosenVariant('sabendo')!.id).toBe('classico');
    expect(chosenVariant('duvido')).toBeNull();
    expect(saveKey('duvido')).toBe('duvido');
    s.setOption(saveKey('sabendo'), 'rounds', 12);
    s.setOption('sabendo', 'mode', 'tudo');
    expect(saveKey('sabendo')).toBe('sabendo:tudo');
    expect(nowPlaying('sabendo')).toMatchObject({ id: 'sabendo', name: 'Tudo ou Nada', max: 16 });
    // O padrão é o da modalidade, não o do jogo nem o da outra.
    expect(gameOptions('sabendo')).toMatchObject({ mode: 'tudo', rounds: 6, finale: true });
    s.setOption(saveKey('sabendo'), 'rounds', 3);
    s.setOption('sabendo', 'mode', 'classico');
    expect(gameOptions('sabendo')).toMatchObject({ mode: 'classico', rounds: 12, finale: false });
    s.setOptions(saveKey('sabendo'), {});
    s.setOption('sabendo', 'mode', 'tudo');
    expect(gameOptions('sabendo')).toMatchObject({ rounds: 3 });
    // Modalidade que não existe mais não derruba o app.
    s.setOption('sabendo', 'mode', 'extinta');
    expect(chosenVariant('sabendo')!.id).toBe('classico');
    s.setOption('sabendo', 'mode', 'classico');
  });

  it('o mínimo de gente é o da modalidade', () => {
    crew('Ana, Beto, Caio');
    useSettings.getState().setOption('sabendo', 'mode', 'equipes');
    expect(playProblem('sabendo')).toMatch(/Quiz em Equipes.*4 pessoas/);
    useSettings.getState().setOption('sabendo', 'mode', 'classico');
    expect(playProblem('sabendo')).toBeNull();
  });

  it('acertos entram nas estatísticas de cada um, e o histórico diz a modalidade', async () => {
    useRecords.getState().resetStats();
    useRecords.getState().clearRecent();
    crew('Ana, Beto, Caio');
    useSettings.getState().setOptions('sabendo:classico', { rounds: 6 });
    await startPlay('sabendo');
    const end = finish();
    expect(end.outcome).toMatchObject({ variant: 'Quiz Clássico' });
    const r = useRecords.getState();
    expect(r.history).toHaveLength(1);
    expect(r.history[0]).toMatchObject({ mode: 'sabendo', variant: 'Quiz Clássico', players: 3 });
    const [ace, other] = [end.outcome!.winners[0]!, end.players.find((p) => p.id !== end.outcome!.winners[0])!.id];
    expect(r.stats[ace]!.quiz).toMatchObject({ asked: 6, right: 6 });
    expect(quizRate(r.stats[ace]!)).toBe(100);
    expect(quizRate(r.stats[other]!)).toBe(0);
    expect(Object.values(r.stats[ace]!.quiz!.cats).reduce((n, [asked]) => n + asked, 0)).toBe(6);
    // Todas as perguntas que apareceram ficam na lista das que demoram a voltar.
    expect(r.seen.sabendo).toHaveLength(end.used.length);

    // A partida seguinte soma e não repete pergunta.
    await startPlay('sabendo');
    const again = finish();
    for (const id of again.used) expect(end.used).not.toContain(id);
    expect(useRecords.getState().stats[ace]!.quiz!.asked).toBe(12);
    // Partida de outro jogo não mexe no aproveitamento.
    expect(useRecords.getState().stats[ace]!.by!.duvido).toBeUndefined();
  });

  it('as da turma entram inteiras, sem o limite de tamanho das outras, e respeitam o total', () => {
    const o = useOwn.getState();
    const long = 'x'.repeat(400);
    expect(o.put('sabendo', 'pergunta', [long, long, 'b'])).toBe(2);
    const id = ownItems('sabendo').find((x) => x.text === long)!.id;
    expect(o.put('sabendo', 'pergunta', ['corrigida'], id)).toBe(1);
    expect(ownItems('sabendo').map((x) => x.text).sort()).toEqual(['b', 'corrigida']);
    expect(o.put('sabendo', 'pergunta', Array.from({ length: 700 }, (_, i) => `p${i}`))).toBe(498);
    expect(ownItems('sabendo')).toHaveLength(500);
    for (const x of [...ownItems('sabendo')]) o.remove('sabendo', x.id);
  });
});

describe('conteúdo próprio', () => {
  it('uma por linha, sem repetir, separado por jogo e por tipo', () => {
    const o = useOwn.getState();
    expect(o.add('verdade', 'verdade', 'Quem é o mais lento?\n\n  quem é o mais LENTO? \nQual foi o pior corte?')).toBe(2);
    expect(o.add('verdade', 'desafio', 'Quem é o mais lento?')).toBe(1);
    expect(ownItems('verdade')).toHaveLength(3);
    expect(ownItems('eununca')).toEqual([]);
    const id = ownItems('verdade')[0]!.id;
    o.edit('verdade', id, '  Novo   texto ');
    expect(ownItems('verdade')[0]!.text).toBe('Novo texto');
    o.edit('verdade', id, '   ');
    expect(ownItems('verdade')[0]!.text).toBe('Novo texto');
    o.remove('verdade', id);
    expect(ownItems('verdade')).toHaveLength(2);
    expect((saved('proprios').state.items as { verdade: object[] }).verdade).toHaveLength(2);
  });
});

it('lê as novidades do changelog', () => {
  expect(parseChangelog('# x\n\n## [1.2.0] - 2026-01-02\n\n- a\n- b\n\n## [1.0.0]\n- c\n')).toEqual([
    { version: '1.2.0', date: '2026-01-02', items: ['a', 'b'] },
    { version: '1.0.0', date: '', items: ['c'] },
  ]);
});
