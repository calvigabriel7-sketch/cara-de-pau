/** O que vale para todos os jogos novos: ficha, conteúdo e regras de conteúdo adulto. */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { MODES } from '../../src/engine/modes';
import { OPTION_GROUPS, type OptionMeta } from '../../src/engine/option-types';
import { QUESTIONS } from '../../src/games/amigos/content';
import { GAMES, listing, loadGame } from '../../src/games/catalog';
import { CHALLENGES } from '../../src/games/duvido/content';
import type { Card } from '../../src/games/engine-kit';
import { DILEMMAS } from '../../src/games/escolha/content';
import { PHRASES } from '../../src/games/eununca/content';
import { FAMILIES, familyOf, GAME_IDS, PLAY_IDS } from '../../src/games/families';
import { FORBIDDEN } from '../../src/games/proibida/content';
import { SITUATIONS } from '../../src/games/provavel/content';
import { IDENTITIES } from '../../src/games/quemsou/content';
import { SENTENCES } from '../../src/games/telefone/content';
import type { GameId } from '../../src/games/types';
import { DARES, TRUTHS } from '../../src/games/verdade/content';
import { anyOptions, crowd, setup } from './games-kit';
import { seededRng } from '../../src/engine/rng';

describe('coleção', () => {
  it('cada jogo está em uma família só, e nenhum ficou de fora', () => {
    expect(FAMILIES.map((f) => f.id)).toEqual(['impostor', 'saber', 'deducao', 'desafios', 'festa', 'amigos']);
    expect(new Set(PLAY_IDS).size).toBe(PLAY_IDS.length);
    expect([...PLAY_IDS].sort()).toEqual([...Object.keys(MODES), ...GAME_IDS].sort());
    for (const id of PLAY_IDS) expect(familyOf(id).games).toContain(id);
  });

  it('não há dois jogos com o mesmo nome', () => {
    const names = PLAY_IDS.map((id) => listing(id).name);
    expect(new Set(names).size).toBe(names.length);
  });

  for (const id of GAME_IDS)
    it(`${GAMES[id].name}: ficha completa, configurações coerentes e módulo que abre`, async () => {
      const c = GAMES[id];
      expect(c.id).toBe(id);
      expect(c.min).toBeGreaterThanOrEqual(2);
      expect(c.max).toBeLessThanOrEqual(24);
      expect(c.steps.length).toBeGreaterThanOrEqual(3);
      for (const t of [c.tagline, c.win, c.score, ...c.steps]) expect(t.length).toBeGreaterThan(8);
      const metas = c.options as unknown as Record<string, OptionMeta<object>>;
      const defaults = c.defaults as Record<string, unknown>;
      expect(Object.keys(metas).sort()).toEqual(Object.keys(defaults).sort());
      for (const k of c.quick) expect(metas, `${id}: ${k}`).toHaveProperty(k);
      const groups = OPTION_GROUPS.map(([g]) => g);
      for (const [k, m] of Object.entries(metas)) {
        expect(groups, k).toContain(m.group);
        const ctl = m.control;
        if (ctl.type === 'choice') expect(ctl.choices.map(([v]) => v), `${id}.${k}`).toContain(defaults[k]);
        if (ctl.type === 'packs') for (const p of defaults[k] as string[]) expect([...c.packs!.map((x) => x.id), 'proprios'], `${id}.${k}`).toContain(p);
      }
      for (const p of c.presets) for (const k of Object.keys(p.patch)) expect(metas, `${id}: preset ${p.id}.${k}`).toHaveProperty(k);
      if (c.presets.length) expect(c.presets[0]!.patch, 'o primeiro conjunto é o padrão').toEqual({});
      expect(existsSync(`src/games/${id}/engine.ts`)).toBe(true);
      const mod = await loadGame(id);
      const s = setup(id, c.min);
      expect(mod.problem(s)).toBeNull();
      expect(mod.create(s)).toMatchObject({ game: id, outcome: null, number: 1 });
      expect(() => mod.create({ ...s, players: [...crowd(c.min - 1), crowd(1)[0]!] })).toThrow(/repetido/);
    });

  it('toda combinação de regras montada na tela é aceita ou explicada', async () => {
    for (const id of GAME_IDS) {
      const mod = await loadGame(id);
      for (let seed = 0; seed < 150; seed++) {
        const rng = seededRng(seed);
        const n = GAMES[id].min + (seed % (GAMES[id].max - GAMES[id].min + 1));
        const s = setup(id, n, anyOptions(id, n, rng), seed);
        const why = mod.problem(s);
        if (why) expect(why.length, id).toBeGreaterThan(15);
        else expect(() => mod.create(s), `${id} ${seed}`).not.toThrow();
      }
    }
  });
});

const DECKS: Record<string, readonly Card[]> = {
  duvido: CHALLENGES, eununca: PHRASES, verdade: [...TRUTHS, ...DARES], provavel: SITUATIONS, escolha: DILEMMAS, proibida: FORBIDDEN, quemsou: IDENTITIES, telefone: SENTENCES, amigos: QUESTIONS,
};
/** Mínimos de conteúdo por jogo, para a roda não esgotar em uma noite. */
const LEAST: Record<string, number> = { duvido: 500, eununca: 180, verdade: 150, provavel: 120, escolha: 120, proibida: 250, quemsou: 450, telefone: 70, amigos: 100 };

describe('conteúdo', () => {
  for (const [id, cards] of Object.entries(DECKS))
    it(`${GAMES[id as GameId].name}: ${LEAST[id]} ou mais, sem repetição, em categorias que existem`, () => {
      expect(cards.length).toBeGreaterThanOrEqual(LEAST[id]!);
      expect(new Set(cards.map((c) => c.id)).size, 'ids').toBe(cards.length);
      const packs = GAMES[id as GameId].packs!;
      const key = (c: Card) => c.text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
      const dup = cards.map(key).filter((k, i, all) => all.indexOf(k) !== i && id !== 'quemsou');
      expect(dup, 'textos repetidos').toEqual([]);
      for (const c of cards) {
        expect(packs.map((p) => p.id), c.text).toContain(c.pack);
        expect(c.text, c.id).toBe(c.text.trim());
        expect(c.text).not.toMatch(/ {2}|undefined|\|/);
      }
      // Toda categoria que aparece na tela tem o que sortear (a da roda vem das pessoas).
      for (const p of packs) if (!(id === 'quemsou' && p.id === 'roda')) expect(cards.filter((c) => c.pack === p.id).length, p.id).toBeGreaterThanOrEqual(8);
    });

  it('desafios do Verdade ou Desafio não pedem bebida, nudez, perigo nem exposição na internet', () => {
    const banned = /\b(beb[ae]|dose|shot|cacha[çc]a|vodka|cerveja|pelad[oa]|tire a (roupa|camisa)|sem roupa|cigarro|fog[oa]|faca|telhado|janela|ligue para|post[ea]|publique|stories|mande mensagem|mensagem para)/i;
    for (const d of DARES.filter((x) => x.pack !== 'adulto')) expect(d.text).not.toMatch(banned);
  });

  it('Eu Nunca: nenhuma tela manda beber', () => {
    const c = GAMES.eununca;
    expect([...c.steps, c.win, c.score].join(' ')).not.toMatch(/\b(beba|bebe|dose|gole)\b/i);
  });

  it('conteúdo 18+ fica de fora mesmo com a categoria marcada, até ser liberado', async () => {
    for (const id of GAME_IDS) {
      const adult = (GAMES[id].packs ?? []).filter((p) => p.adult).map((p) => p.id);
      if (!adult.length) continue;
      const mod = await loadGame(id);
      expect(mod.problem(setup(id, 6, { packs: adult })), id).toBeTruthy();
      expect(mod.problem(setup(id, 6, { packs: adult }, 1, { adult: true })), id).toBeNull();
    }
  });
});
