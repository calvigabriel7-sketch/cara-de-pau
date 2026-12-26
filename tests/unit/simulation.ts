/** Joga partidas inteiras com escolhas aleatórias e confere o que precisa ser verdade em todas. */
import { expect, it } from 'vitest';
import { addStroke, askWhom, begin, cast, closeCount, countVote, currentPlayer, decideAloud, endInterrogation, freeAsking, judgeGuess, needsAnswer, nextTurn, openVote, proceed, registerAnswers, seen } from '../../src/engine/match';
import { BASE_MODES, MODES } from '../../src/engine/modes';
import { alive, isHostile, standing } from '../../src/engine/outcome';
import { pick, randInt, seededRng, shuffle, type Rng } from '../../src/engine/rng';
import { recordMatch } from '../../src/engine/stats';
import type { Match, MatchOptions, ModeId } from '../../src/engine/types';
import { allowedTargets, nextVoter } from '../../src/engine/voting';
import { make, SOURCE } from './helpers';

const NOW = 1_000_000;

function must(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(what);
}

function randomOptions(rng: Rng, n: number): Partial<MatchOptions> {
  const bool = () => rng() < 0.5;
  return {
    impostors: randInt(rng, 0, Math.max(1, Math.floor((n - 1) / 2))),
    secretCount: bool(), infiltrators: randInt(rng, 0, 3), bluffers: randInt(rng, 0, 3),
    clueLevel: pick(rng, ['nenhuma', 'vaga', 'media', 'categoria', 'especifica']),
    difficulty: pick(rng, ['misturado', 'facil', 'medio', 'dificil']),
    laps: randInt(rng, 1, 3), timer: pick(rng, [0, 30, 120]), turnTimer: pick(rng, [0, 10]), strokeLimit: pick(rng, [0, 1, 3]),
    voting: pick(rng, ['contagem', 'digital', 'verbal']), selfVote: bool(), tie: pick(rng, ['revotar', 'discutir', 'ninguem']), format: pick(rng, ['eliminacao', 'unica']),
    finalGuess: bool(), revealRoles: bool(), impostorsKnow: bool(), awareImpostor: bool(), shuffleOrder: bool(), guided: bool(), balanced: bool(), scoring: bool(),
    answerMode: pick(rng, ['individual', 'responsavel']), placeRoles: bool(), mimicVariant: pick(rng, ['sem', 'pista', 'diferente']), drawClue: bool(),
    randomCount: bool(), clueSpread: pick(rng, ['igual', 'diferente']), tellCategory: bool(), pairDistance: pick(rng, ['par', 'tema', 'contraste']),
    cluesPerTurn: randInt(rng, 1, 3), guessTries: randInt(rng, 1, 3), impostorStarts: bool(), avoidRepeats: bool(), hideQuestion: bool(),
    askOrder: pick(rng, ['sorteada', 'livre']), accusations: bool(), soundAllowed: bool(), inkColors: bool(),
    multiAccuse: bool(), factionSplit: pick(rng, ['equilibrado', 'assimetrico']), chaosIntensity: pick(rng, ['leve', 'moderada', 'caotica']),
  };
}

function simulate(mode: ModeId, n: number, seed: number): Match {
  const r = seededRng(seed * 7919 + n);
  const options = randomOptions(r, n);
  const { match, rng } = make(mode, n, options, seed);
  let m = begin(match);
  for (let step = 0; m.stage !== 'resultado'; step++) {
    if (step > 3000) throw new Error(`Partida sem fim: ${mode} ${n} ${seed} ${m.stage}`);
    const before = m.stage;
    switch (m.stage) {
      case 'revelacao': m = seen(m, needsAnswer(m) ? 'resposta' : undefined); break;
      case 'registro': m = registerAnswers(m, {}); break;
      case 'mural': case 'discussao': m = openVote(m); break;
      case 'turnos': {
        if (freeAsking(m)) m = askWhom(m, pick(r, alive(m).map((s) => s.player.id).filter((id) => id !== currentPlayer(m).id)));
        m = nextTurn(m, rng, NOW);
        break;
      }
      case 'desenho': m = nextTurn(addStroke(m, { by: currentPlayer(m).id, pts: [1, 2, 3, 4] }), rng, NOW); break;
      case 'interrogatorio': m = endInterrogation(m, NOW); break;
      case 'votacao': {
        const v = m.vote!;
        must(v.slots >= 1 && v.limit >= 1 && v.candidates.length + v.declarations.length >= 1, 'votação sem vagas');
        if (BASE_MODES[m.base].ballot === 'eliminacao' && m.options.format === 'unica' && !v.revote) must(v.slots === alive(m).filter((s) => isHostile(s.role)).length, 'vagas diferentes do número de impostores');
        if (m.options.voting === 'contagem') {
          for (let i = randInt(r, 0, v.voters.length * Math.min(v.limit, 4)); i > 0; i--) m = countVote(m, pick(r, [...v.candidates, ...v.declarations]), 1);
          m = closeCount(m);
        } else if (m.options.voting === 'digital') {
          const voter = nextVoter(v)!;
          const targets = allowedTargets(v, voter, m.options.selfVote);
          must(targets.length > 0, 'eleitor sem alvo possível');
          const people = targets.filter((t) => !t.startsWith('#'));
          m = cast(m, voter, v.limit > 1 && people.length > 1 && r() < 0.7 ? shuffle(r, people).slice(0, randInt(r, 1, Math.min(v.limit, people.length))) : [pick(r, targets)]);
        } else m = decideAloud(m, r() < 0.2 ? [] : r() < 0.5 ? shuffle(r, v.candidates).slice(0, randInt(r, 1, Math.min(v.limit, v.candidates.length))) : [pick(r, [...v.candidates, ...v.declarations])]);
        break;
      }
      case 'apuracao': m = proceed(m, rng, NOW, { source: SOURCE, recent: [] }); break;
      case 'chance': m = judgeGuess(m, r() < 0.5); break;
      default: throw new Error(`Etapa inesperada ${m.stage}`);
    }
    // O estado precisa sobreviver a ser salvo e recuperado em qualquer etapa.
    if (m.stage !== before) m = JSON.parse(JSON.stringify(m)) as Match;
  }
  return m;
}

const same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

function verify(m: Match, n: number) {
  const o = m.outcome!;
  const def = BASE_MODES[m.base];
  const ids = m.seats.map((s) => s.player.id);
  must(m.seats.length === n, 'número de lugares');
  for (const s of m.seats) {
    must(def.roles.includes(s.role), `papel ${s.role}`);
    must(!!(s.secret.role || s.secret.main) && !/undefined|null\b|\{/.test((s.secret.role ?? '') + s.secret.kicker + s.secret.main + s.secret.note), `segredo ${JSON.stringify(s.secret)}`);
  }
  must(o.winners.every((id) => ids.includes(id)), 'vencedor fora da partida');
  must(Object.values(o.points).every((p) => Number.isInteger(p) && p >= 0), 'pontos');
  must(m.options.scoring || Object.keys(o.points).length === 0, 'pontuou com placar desligado');
  must((o.winner === 'ninguem') === (o.winners.length === 0), 'vencedor vazio');
  must(!!o.title && !!o.reason, 'texto do resultado');
  if (def.ballot === 'eliminacao') {
    const hostile = m.seats.filter((s) => isHostile(s.role)).map((s) => s.player.id);
    must(hostile.length >= 1 && hostile.length < n - hostile.length, 'proporção de impostores');
    must(same(o.winners, o.winner === 'impostores' ? hostile : ids.filter((id) => !hostile.includes(id))), 'lado vencedor');
    const out = m.log.flatMap((l) => l.outs);
    must(new Set(out).size === out.length && out.length === n - alive(m).length, 'saídas não batem com a roda');
    const caught = hostile.every((id) => out.includes(id));
    if (m.guess?.right !== true) must(o.winner === (caught ? 'grupo' : 'impostores'), 'vitória contradiz quem saiu');
    if (m.guess) must(caught, 'palpite sem pegar todos');
    if (m.options.format === 'eliminacao') must(caught || standing(m) === 'impostores', 'acabou antes da hora');
    else must(out.length <= hostile.length, 'saiu gente demais');
    const asked = [...(m.past ?? []).map((p) => p.contentId), m.content.id];
    must(new Set(asked).size === asked.length, 'pergunta repetida');
    must(m.base === 'pergunta' ? asked.length === m.round : asked.length === 1, 'rodada sem pergunta nova');
  } else must(alive(m).length === n, 'eliminou em modo sem eliminação');
  const book = recordMatch({}, m);
  must(Object.keys(book).length === n, 'estatísticas');
}

export function simulateMode(mode: ModeId, matches = 400) {
  it(`${MODES[mode].name}: ${matches} partidas terminam com resultado coerente`, () => {
    let done = 0;
    for (let seed = 0; seed < matches; seed++) {
      const n = randInt(seededRng(seed), MODES[mode].min, 24);
      try {
        verify(simulate(mode, n, seed), n);
      } catch (e) {
        throw new Error(`${mode}, ${n} pessoas, semente ${seed}: ${(e as Error).message}`, { cause: e });
      }
      done++;
    }
    expect(done).toBe(matches);
  });
}
