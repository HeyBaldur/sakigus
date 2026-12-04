import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GAME_TITLE } from '../../domain/gameInfo.ts';
import type { LocaleCode } from '../../domain/settings/LocaleCode.ts';
import { DictionaryTranslator } from '../../infrastructure/i18n/DictionaryTranslator.ts';
import type { GameBridge, HudSnapshot, ScreenKey } from '../bridge/GameBridge.ts';
import type { GameDependencies, GameFactory } from '../phaser/GameHandle.ts';
import { GameOverlay, type OverlayState } from './components/GameOverlay.tsx';
import { Hud } from './components/Hud.tsx';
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
}

type GameState = 'loading' | 'ready';

const LIFE_LOST_MS = 1800;

const Shell = ({ bridge, gameFactory, initialLocale, services }: AppProps): ReactNode => {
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
        setOverlay({ kind: 'levelComplete', score });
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

  const resume = useCallback(() => {
    setOverlay({ kind: 'none' });
    bridge.toGame.emit('resumeGame', {});
  }, [bridge]);

  return (
    <main className="app-shell" data-game-state={gameState} data-screen={screen}>
      <header className="app-header">
        <h1>{GAME_TITLE}</h1>
        <p>{t('app.tagline')}</p>
      </header>
      <section className="game-frame" aria-busy={gameState === 'loading'}>
        <PhaserGameHost gameFactory={gameFactory} dependencies={dependencies} />
        {screen === 'level' && hud !== null && <Hud snapshot={hud} />}
        <GameOverlay state={overlay} onResume={resume} />
        {gameState === 'loading' && <p className="game-loading">{t('app.loading')}</p>}
      </section>
      <footer className="app-footer">
        <p className="app-controls">{t('app.controls')}</p>
        <LanguageSelector
          onLocaleChange={(locale) => {
            bridge.toGame.emit('localeChanged', { locale });
          }}
        />
      </footer>
    </main>
  );
};

export const App = (props: AppProps): ReactNode => (
  <I18nProvider initialLocale={props.initialLocale}>
    <Shell {...props} />
  </I18nProvider>
);
