import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GAME_TITLE } from '../../domain/gameInfo.ts';
import type { LocaleCode } from '../../domain/settings/LocaleCode.ts';
import { DictionaryTranslator } from '../../infrastructure/i18n/DictionaryTranslator.ts';
import type { GameBridge, HudSnapshot, ScreenKey } from '../bridge/GameBridge.ts';
import type { GameDependencies, GameFactory } from '../phaser/GameHandle.ts';
import { GameOverlay, type OverlayState } from './components/GameOverlay.tsx';
import { ControlsGuide } from './components/ControlsGuide.tsx';
import { Hud } from './components/Hud.tsx';
import { RuneFrame, RuneHeading, cutStyle } from './components/RuneFrame.tsx';
import { Chronicle, Journey } from './components/SidePanels.tsx';
import { LanguageSelector } from './components/LanguageSelector.tsx';
import { PhaserGameHost } from './components/PhaserGameHost.tsx';
import { I18nProvider, useI18n } from './i18n/I18nContext.tsx';

export type GameServices = Pick<
  GameDependencies,
  'levels' | 'audio' | 'createInput' | 'reportHero'
>;

interface AppProps {
  readonly bridge: GameBridge;
  readonly gameFactory: GameFactory;
  readonly initialLocale: LocaleCode;
  readonly services: GameServices;
  readonly layout?: 'game' | 'site';
}

type GameState = 'loading' | 'ready';

const LIFE_LOST_MS = 1800;

const FRAME_CORNERS = [
  'top-[5.5px] left-[5.5px] [clip-path:polygon(0_0,100%_0,0_100%)]',
  'top-[5.5px] right-[5.5px] [clip-path:polygon(0_0,100%_0,100%_100%)]',
  'bottom-[5.5px] left-[5.5px] [clip-path:polygon(0_0,100%_100%,0_100%)]',
  'bottom-[5.5px] right-[5.5px] [clip-path:polygon(100%_0,100%_100%,0_100%)]',
] as const;

const Shell = ({
  bridge,
  gameFactory,
  initialLocale,
  services,
  layout = 'game',
}: AppProps): ReactNode => {
  const { t } = useI18n();
  const [gameState, setGameState] = useState<GameState>('loading');
  const [screen, setScreen] = useState<ScreenKey>('title');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [overlay, setOverlay] = useState<OverlayState>({ kind: 'none' });
  const dependencies = useMemo<GameDependencies>(
    () => ({
      bridge,
      initialLocale,
      createTranslator: (locale) => new DictionaryTranslator(locale),
      ...services,
    }),
    [bridge, initialLocale, services],
  );

  useEffect(() => {
    const { toUi, toGame } = bridge;
    const unsubscribers = [
      toUi.on('sceneReady', () => {
        setGameState('ready');
      }),
      toUi.on('screenChanged', ({ screen: next }) => {
        setScreen(next);
        setOverlay({ kind: 'none' });
      }),
      toUi.on('hudUpdated', setHud),
      toUi.on('pauseRequested', () => {
        setOverlay({ kind: 'paused' });
        toGame.emit('pauseGame', {});
      }),
      toUi.on('lifeLost', ({ livesLeft }) => {
        setOverlay({ kind: 'lifeLost', lives: livesLeft });
      }),
      toUi.on('levelCompleted', ({ score }) => {
        setOverlay({ kind: 'levelComplete', score, canContinue: false });
      }),
      toUi.on('continueReady', () => {
        setOverlay((current) =>
          current.kind === 'levelComplete' ? { ...current, canContinue: true } : current,
        );
      }),
      toUi.on('gameOver', ({ finalScore }) => {
        setOverlay({ kind: 'gameOver', score: finalScore });
      }),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }, [bridge]);

  useEffect(() => {
    if (overlay.kind !== 'lifeLost') return;
    const timer = setTimeout(() => {
      setOverlay({ kind: 'none' });
    }, LIFE_LOST_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [overlay]);

  const pause = useCallback(() => {
    setOverlay({ kind: 'paused' });
    bridge.toGame.emit('pauseGame', {});
  }, [bridge]);

  const resume = useCallback(() => {
    setOverlay({ kind: 'none' });
    bridge.toGame.emit('resumeGame', {});
  }, [bridge]);

  const world = hud?.world ?? 1;

  const stage = (
    <>
      <PhaserGameHost gameFactory={gameFactory} dependencies={dependencies} />
      {screen === 'level' && hud !== null && <Hud snapshot={hud} />}
      {screen === 'level' && overlay.kind === 'none' && (
        <button
          type="button"
          className="pause-button"
          aria-label={t('hud.pause')}
          data-testid="pause-button"
          onClick={pause}
        >
          <span aria-hidden="true">II</span>
        </button>
      )}
      <GameOverlay state={overlay} onResume={resume} />
      {gameState === 'loading' && <p className="game-loading">{t('app.loading')}</p>}
    </>
  );

  if (layout === 'game')
    return (
      <main
        className="app-shell flex h-dvh w-screen items-center justify-center overflow-hidden bg-black text-moonlight"
        data-game-state={gameState}
        data-screen={screen}
      >
        <h1 className="sr-only">{GAME_TITLE}</h1>
        <section
          className="game-frame game-fill relative h-dvh w-screen overflow-hidden bg-night-950 [container-type:size]"
          aria-busy={gameState === 'loading'}
        >
          {stage}
        </section>
      </main>
    );

  return (
    <main
      className="app-shell rune-backdrop flex h-dvh flex-col overflow-hidden p-2 text-moonlight sm:p-3"
      data-game-state={gameState}
      data-screen={screen}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-[2400px] flex-1 flex-col gap-3">
        <RuneFrame
          cut={18}
          className="z-20 shrink-0"
          innerClassName="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-2"
        >
          <header className="contents">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 rotate-45 place-items-center border border-relic/80 bg-gradient-to-br from-haze-700 to-night-950 shadow-[0_0_18px_rgb(79_179_169/45%),inset_0_0_10px_rgb(180_240_112/25%)]"
              >
                <img src="assets/generated/forest/gem.svg" alt="" className="size-7 -rotate-45" />
              </span>
              <div className="min-w-0">
                <h1 className="m-0 font-display text-2xl leading-none whitespace-nowrap text-moonlight [text-shadow:0_0_14px_rgb(200_255_143/35%)] sm:text-3xl">
                  {GAME_TITLE}
                </h1>
                <p className="m-0 mt-1 hidden text-xs text-mist md:block">{t('app.tagline')}</p>
              </div>
            </div>
            <nav className="flex flex-wrap items-center gap-2">
              <span className="rune-tag bg-moss-400 px-6 py-1 font-display text-base text-night-950">
                {t('panel.world', { world })}
              </span>
              <span className="rune-tag bg-relic/40 p-px">
                <span className="rune-tag block bg-night-900 px-6 py-1 font-display text-base text-haze-300">
                  {t('title.subtitle')}
                </span>
              </span>
            </nav>
            <div className="ml-auto">
              <LanguageSelector
                onLocaleChange={(locale) => {
                  bridge.toGame.emit('localeChanged', { locale });
                }}
              />
            </div>
          </header>
        </RuneFrame>
        <div className="relative min-h-0 flex-1 [container-type:size]">
          <div className="flex h-full flex-col gap-3 xl:flex-row xl:gap-4">
            <div className="relative w-[min(100cqw,calc((100cqh-150px)*16/9))] shrink-0 self-center p-[5.5px] xl:w-[min(calc(100cqw-276px),calc((100cqh-12px)*16/9))]">
              <span
                aria-hidden="true"
                className="chamfer rune-border absolute inset-0"
                style={cutStyle(16)}
              />
              <span
                aria-hidden="true"
                className="chamfer rune-fill absolute inset-[1.5px]"
                style={cutStyle(15.4)}
              />
              <section
                className="game-frame @container relative aspect-video overflow-hidden bg-night-950"
                aria-busy={gameState === 'loading'}
              >
                {stage}
              </section>
              {FRAME_CORNERS.map((corner) => (
                <span
                  key={corner}
                  aria-hidden="true"
                  className={`pointer-events-none absolute size-[13px] bg-[#0c1c17] ${corner}`}
                />
              ))}
            </div>
            <aside className="relative hidden min-w-[260px] flex-1 xl:block">
              <div className="rune-scroll absolute inset-0 flex flex-col gap-3 overflow-y-auto">
                <RuneFrame innerClassName="p-4" delay={180}>
                  <Journey />
                </RuneFrame>
                <RuneFrame innerClassName="p-4" delay={240}>
                  <section>
                    <RuneHeading>{t('panel.controls')}</RuneHeading>
                    <ControlsGuide layout="card" />
                  </section>
                </RuneFrame>
                <RuneFrame className="min-h-[150px] flex-1" innerClassName="p-4" delay={300}>
                  <Chronicle />
                </RuneFrame>
              </div>
            </aside>
            <div className="flex min-h-0 flex-1 flex-col gap-3 xl:hidden">
              <RuneFrame className="shrink-0" innerClassName="px-5 py-3">
                <footer>
                  <ControlsGuide layout="bar" />
                </footer>
              </RuneFrame>
              <RuneFrame
                className="min-h-0 flex-1 [@media(max-height:860px)]:hidden"
                innerClassName="p-4"
              >
                <Chronicle />
              </RuneFrame>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export const App = (props: AppProps): ReactNode => (
  <I18nProvider initialLocale={props.initialLocale}>
    <Shell {...props} />
  </I18nProvider>
);
