import { useEffect, useMemo, useState } from 'react';
import { sfx } from '../../audio/sounds';
import { allCategories } from '../../content';
import { MODES } from '../../engine/modes';
import { OPTIONS, presetsFor, resolveOptions, visibleOptions } from '../../engine/options';
import type { OptionMeta, OptionValue } from '../../engine/option-types';
import type { MatchOptions, ModeId } from '../../engine/types';
import { GAMES, loadGame } from '../../games/catalog';
import { familyOf, isGame, isMode } from '../../games/families';
import { ownCats } from '../../games/sabendo/own';
import type { CustomItem, GameId, PlayId, Variant } from '../../games/types';
import { useNav } from '../../store/nav';
import { useOwn } from '../../store/own';
import { useRoster } from '../../store/roster';
import { chosenVariant, gameDefaults, gameOptions, nowPlaying, saveKey, useSettings } from '../../store/settings';
import { clearTable, playProblem, startPlay, useOpenTable } from '../../store/table';
import { useWords } from '../../store/words';
import { Face } from '../art/Face';
import { PlayArt, WayArt } from '../art/PlayArt';
import { Btn, Confirm, IconBtn, Screen, Sheet } from '../components/basics';
import { Icon } from '../components/Icon';
import { Options, type OptionsProps } from '../components/Options';
import { Rules } from '../components/Rules';
import { toast } from '../components/toast';
import { Ways } from '../components/Ways';

/** Jogos cujo conteúdo sai das categorias de palavras. */
const USES_WORDS: PlayId[] = ['classico', 'pista', 'invisivel', 'misturadas', 'misterioso', 'faccoes', 'caos', 'roleta'];

type Values = Record<string, OptionValue>;
const NONE: CustomItem[] = [];

/** Configurações de qualquer jogo no mesmo formato. */
function useSetup(id: PlayId, players: number): Pick<OptionsProps, 'metas' | 'keys' | 'quick' | 'value' | 'defaults' | 'presets'> {
  const all = useSettings((s) => s.perMode);
  return useMemo(() => {
    if (isGame(id)) {
      const c = GAMES[id];
      // Com modalidades, só aparecem as escolhas que valem na que está marcada.
      const v = chosenVariant(id, all);
      const value = gameOptions(id, all) as Values;
      const metas = c.options as unknown as Record<string, OptionMeta<object>>;
      const { quick, presets } = v ?? c;
      return { metas, value, defaults: gameDefaults(id, all), quick, presets, keys: (v?.keys ?? Object.keys(metas)).filter((k) => metas[k]!.when?.(value, players) ?? true) };
    }
    const mode = id as ModeId;
    const saved = all[mode];
    const resolved = resolveOptions(mode, saved as Partial<MatchOptions> | undefined);
    return { metas: OPTIONS as OptionsProps['metas'], value: resolved as unknown as Values, defaults: resolveOptions(mode, undefined) as unknown as Values, quick: MODES[mode].quick, presets: presetsFor(mode), keys: visibleOptions(mode, resolved, players) };
  }, [id, all, players]);
}

/** Última parada antes de começar: quem está na roda e as regras, do essencial ao detalhe. */
export function Prepare({ mode }: { mode: PlayId }) {
  const settings = useSettings();
  const m = nowPlaying(mode, settings.perMode);
  const variant = chosenVariant(mode, settings.perMode);
  const key = saveKey(mode, settings.perMode);
  const { go } = useNav();
  const { players, groups, groupId, loadGroup } = useRoster();
  const custom = useWords((s) => s.categories);
  const own = useOwn((s) => (isGame(mode) && s.items[mode]) || NONE);
  const mine = useMemo(() => (mode === 'sabendo' ? ownCats(own) : []), [mode, own]);
  const open = useOpenTable();
  const [ready, setReady] = useState(isMode(mode));
  const [sheet, setSheet] = useState<null | 'regras' | 'largar' | 'modalidade'>(null);
  const [busy, setBusy] = useState(false);
  const people = Math.max(players.length, m.min);
  const setup = useSetup(mode, people);

  // O jogo já vai para a memória enquanto a turma escolhe as regras.
  useEffect(() => {
    if (isGame(mode)) loadGame(mode).then(() => setReady(true), () => toast('Não deu para abrir este jogo. Conecte à internet uma vez e tente de novo.'));
  }, [mode]);

  // Recalcula quando as escolhas mudam: a mensagem acompanha a tela.
  const problem = useMemo(() => playProblem(mode, players.length), [mode, players, settings.perMode, settings.categories, settings.adult, custom, own, ready]);
  const cats = allCategories(custom).filter((c) => settings.categories.includes(c.id) && (settings.adult || !c.adult));
  const card = isGame(mode) ? GAMES[mode as GameId] : null;
  const others = groups.filter((g) => g.id !== groupId).slice(0, 4);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const route = await startPlay(mode);
      sfx.start();
      go(route);
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <Screen
        title={m.name} side={<IconBtn icon="folhetos" label="Regras" onClick={() => setSheet('regras')} />}
        foot={
          <>
            {problem && <p className="warn" role="alert">{problem}</p>}
            {problem && players.length < m.min
              ? <Btn onClick={() => go({ name: 'jogadores', next: mode })}>Chamar mais gente</Btn>
              : <Btn size="big" paper={m.paper} disabled={problem !== null || !ready} quiet onClick={() => (open ? setSheet('largar') : void start())}>{mode === 'roleta' ? 'Girar a roleta' : mode === 'caos' ? 'Soltar o caos' : 'Começar'}</Btn>}
          </>
        }
      >
        <div className={`stack fam-${familyOf(mode).id}`}>
          <button type="button" className="table-line" onClick={() => (sfx.tap(), go({ name: 'jogadores', next: mode }))} aria-label={`${players.length} na roda. Mudar quem joga`}>
            <span className="faces">{players.slice(0, 7).map((p) => <Face key={p.id} id={p.avatar} />)}</span>
            <span><b>{players.length} na roda</b><span className="s">Mudar</span></span>
          </button>
          {others.length > 0 && (
            <div className="choice" role="group" aria-label="Grupos salvos">
              {others.map((g) => <button key={g.id} type="button" className="pick" onClick={() => (sfx.tap(), loadGroup(g.id), toast(`${g.name} na roda.`))}>{g.name}<span className="n">{g.players.length}</span></button>)}
            </div>
          )}
          {variant ? (
            <button type="button" className={`setup-art way-now p-${m.paper}`} onClick={() => (sfx.tap(), setSheet('modalidade'))}>
              <WayArt id={variant.id} /><span><b>{variant.tagline}</b><span className="s">Trocar modalidade</span></span>
            </button>
          ) : <div className={`setup-art p-${m.paper}`} aria-hidden="true"><PlayArt id={mode} /></div>}
          {USES_WORDS.includes(mode) && (
            <button type="button" className="item" style={{ borderBottom: 0 }} onClick={() => (sfx.tap(), go({ name: 'categorias' }))}>
              <span>
                <b>Categorias de palavras</b>
                <span className="s">{cats.length === 0 ? 'Nenhuma escolhida' : cats.length <= 3 ? cats.map((c) => c.name).join(', ') : `${cats.length} categorias, ${cats.reduce((n, c) => n + c.count, 0)} palavras`}</span>
              </span>
              <Icon name="seta" className="chev" />
            </button>
          )}
          {card?.brief && <p className="cast-line" aria-live="polite">{card.brief(setup.value as never, people)}</p>}
          <Options
            key={key} {...setup} players={people}
            {...(card ? { packs: { list: (card.packs ?? []).filter((p) => settings.adult || !p.adult), own: own.length, mine, onOwn: () => go({ name: 'proprios', game: card.id }) } } : {})}
            onChange={(k, v) => settings.setOption(key, k, v)}
            onPreset={(patch) => settings.setOptions(key, { ...settings.perMode[key], ...patch })}
            onReset={() => (settings.setOptions(key, {}), toast('Regras no padrão.'))}
          />
        </div>
      </Screen>
      {sheet === 'regras' && <Sheet title={m.name} onClose={() => setSheet(null)}><Rules id={mode} variant={variant?.id} /></Sheet>}
      {sheet === 'modalidade' && variant && (
        <Sheet title="Modalidades" onClose={() => setSheet(null)}>
          <Ways list={card!.variants as Variant[]} value={variant.id} onPick={(id) => (settings.setOption(mode, 'mode', id), setSheet(null))} />
        </Sheet>
      )}
      {sheet === 'largar' && (
        <Confirm
          title="Largar a partida aberta?" text="O que já foi sorteado será descartado. Pontos e grupos ficam guardados."
          yes="Largar e começar outra" no="Voltar" onClose={() => setSheet(null)}
          onYes={() => {
            clearTable();
            setSheet(null);
            void start();
          }}
        />
      )}
    </>
  );
}

