import { MODE_IDS } from '../engine/modes';
import { isHostile } from '../engine/outcome';
import type { Id, Match, MatchOptions, RoundLog, Tally } from '../engine/types';
import { newVote } from '../engine/voting';
import type { Migrations } from './storage';

type Data = Record<string, unknown>;

/** Até a 1.0.1 cada votação tirava uma pessoa só: `out` em vez de `outs`, `top` em vez de `tied`. */
interface OldLog { number: number; tally: (Omit<Tally, 'tied'> & { top: string[] }) | null; ballots: Record<Id, string[]>; out: Id | null }

const newLog = ({ number, tally, ballots, out }: OldLog): RoundLog => ({
  number, ballots, outs: out ? [out] : [],
  tally: tally && { counts: tally.counts, decided: tally.decided, tied: tally.tie ? tally.top : [], tie: tally.tie },
});

function upgradeMatch(old: Match): Match {
  const m: Match = { ...old, log: (old.log as unknown as OldLog[]).map(newLog), vote: old.vote && newVote(old.vote) };
  if (m.options.voting === 'verbal') m.options = { ...m.options, voting: 'contagem' };
  // Com vários impostores numa votação só, a regra mudou no meio: a roda vota de novo.
  const voting = m.stage === 'votacao' || m.stage === 'apuracao' || m.stage === 'chance';
  if (voting && m.options.format === 'unica' && m.seats.filter((s) => isHostile(s.role)).length > 1)
    return { ...m, stage: 'discussao', clock: null, vote: null, guess: null, log: [], seats: m.seats.map((s) => ({ ...s, alive: true })) };
  return m;
}

/** Configurações que nasceram na 2.0.0, com o valor que mantém a partida aberta igual ao que era. */
const v2Options = (m: Match): Partial<MatchOptions> => ({
  // Até a 1.1.0, "quantidade secreta" também sorteava a quantidade. Agora são duas escolhas.
  randomCount: m.options.secretCount,
  clueSpread: 'igual', tellCategory: false, pairDistance: 'par', cluesPerTurn: 1, guessTries: 1, impostorStarts: true, avoidRepeats: true,
  questionKinds: ['numero', 'nota', 'jogador', 'texto'], hideQuestion: false, askOrder: 'sorteada', accusations: m.base === 'local', soundAllowed: false, inkColors: false,
  genres: ['Praia', 'Festas', 'Mistério', 'Viagens', 'Situações absurdas', 'Aventura', 'Cotidiano', 'Comédia'],
  chaosMods: ['palavraUnica', 'tresSegundos', 'semRepeticao', 'mimicaRelampago', 'emoji', 'interrogatorio', 'ordemMaluca', 'dicaProibida', 'acusacaoFinal'],
});

export const MATCH_MIGRATIONS: Migrations = {
  2: (old) => ({ ...old, match: old.match ? upgradeMatch(old.match as Match) : null }),
  3: (old) => {
    const m = old.match as Match | null;
    return { ...old, match: m && { ...m, options: { ...v2Options(m), ...m.options } } };
  },
};

/** Categorias de palavras até a 1.1.0 e as que nasceram na 2.0.0. */
const V1_CATEGORIES = ['objetos', 'animais', 'comidas', 'bebidas', 'profissoes', 'lugares', 'paises', 'brasil', 'riogrande', 'esportes', 'futebol', 'filmes', 'musica', 'cultura', 'internet', 'jogos', 'tecnologia', 'marcas', 'praia', 'festas', 'churrasco', 'faculdade', 'cotidiano', 'relacionamentos', 'engracadas'];
const V2_CATEGORIES = ['trabalho', 'infancia', 'roupas', 'corpo', 'fantasia', 'natureza'];

export const SETTINGS_MIGRATIONS: Migrations = {
  // "Verbal" era a votação em voz alta. Agora ela soma os votos na tela.
  2: (old) => {
    const shared = (old.shared ?? {}) as Data;
    return shared.voting === 'verbal' ? { ...old, shared: { ...shared, voting: 'contagem' } } : old;
  },
  // Cada modo passa a guardar as próprias escolhas: o que era comum é copiado para todos.
  3: ({ shared = {}, perMode = {}, ...old }) => {
    const mine = perMode as Record<string, Data>;
    const common = shared as Data;
    const next = Object.fromEntries(MODE_IDS.flatMap((id) => {
      const o: Data = { ...common, ...mine[id] };
      if (o.secretCount === true) o.randomCount = true;
      return Object.keys(o).length ? [[id, o]] : [];
    }));
    // Quem jogava com todas as categorias continua com todas; quem escolheu algumas fica como estava.
    const on = old.categories as string[] | undefined;
    const categories = on && V1_CATEGORIES.every((id) => on.includes(id)) ? [...on, ...V2_CATEGORIES] : on;
    return { ...old, ...(categories && { categories }), perMode: next };
  },
};

interface OldQuest { who: unknown; asked: number; done: null | 'acertou' | 'desistiu' }

/**
 * Quem Sou Eu? até a 2.0.0: contava perguntas, e a vez rodava a cada resposta. Quem já descobriu
 * mantém a colocação, com uns 15 segundos por pergunta; quem não descobriu recomeça a vez.
 */
function upgradeQuemSou({ hits = [], skipped = [], quests = {}, ...g }: Data): Data {
  const { limit: _, tries: __, pass: ___, ...options } = g.options as Data;
  const race = options.style === 'testa';
  return {
    ...g, startedAt: null, seen: (hits as string[]).length + (skipped as string[]).length,
    options: { ...options, hold: 'testa', tilt: true, cap: 0 },
    quests: Object.fromEntries(Object.entries(quests as Record<Id, OldQuest>).map(([id, q]) => [id, { who: q.who, ms: q.done ? Math.max(1, q.asked) * 15_000 : 0, done: q.done }])),
    ...(!race && g.stage === 'jogo' && { stage: 'vez' }),
  };
}

export const GAME_MIGRATIONS: Migrations = {
  2: (old) => {
    const g = old.game as Data | null;
    return g?.game === 'quemsou' && 'hits' in g ? { ...old, game: upgradeQuemSou(g) } : old;
  },
  // O gesto de inclinar da 2.1.0 deu lugar ao toque na tela inteira.
  3: (old) => {
    const g = old.game as Data | null;
    if (g?.game !== 'quemsou') return old;
    const { tilt: _, ...options } = g.options as Data;
    return { ...old, game: { ...g, options } };
  },
};
