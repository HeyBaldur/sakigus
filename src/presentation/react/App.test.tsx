import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createFakeServices } from '../../../tests/support/fakeServices.ts';
import { GAME_TITLE } from '../../domain/gameInfo.ts';
import { createGameBridge, type GameBridge, type HudSnapshot } from '../bridge/GameBridge.ts';
import type { GameFactory } from '../phaser/GameHandle.ts';
import { App } from './App.tsx';

const createFakeFactory = () => {
  const destroy = vi.fn();
  const factory = vi.fn<GameFactory>(() => ({ destroy }));
  return { factory, destroy };
};

const renderApp = (bridge: GameBridge = createGameBridge(), layout: 'game' | 'site' = 'game') => {
  const { factory, destroy } = createFakeFactory();
  const view = render(
    <App
      bridge={bridge}
      gameFactory={factory}
      initialLocale="en"
      services={createFakeServices()}
      layout={layout}
    />,
  );
  return { ...view, factory, destroy, bridge };
};

const HUD: HudSnapshot = {
  world: 1,
  levelNameKey: 'level.w1l1.name',
  score: 1200,
  gems: 7,
  lives: 3,
  secondsLeft: 245,
  power: 'base',
};

describe('App', () => {
  it('shows only the game by default, without the surrounding page', () => {
    renderApp();
    expect(screen.getByTestId('game-host')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Language' })).not.toBeInTheDocument();
    expect(screen.queryByText('Chronicle')).not.toBeInTheDocument();
  });

  it('shows the title and a loading message until the scene is ready', () => {
    const { bridge } = renderApp();
    expect(screen.getByRole('heading', { name: GAME_TITLE })).toBeInTheDocument();
    expect(screen.getByText('Waking the forest…')).toBeInTheDocument();
    act(() => {
      bridge.toUi.emit('sceneReady', { sceneKey: 'title' });
    });
    expect(screen.queryByText('Waking the forest…')).not.toBeInTheDocument();
  });

  it('creates the game once and destroys it on unmount', () => {
    const { factory, destroy, unmount } = renderApp();
    expect(factory).toHaveBeenCalledTimes(1);
    unmount();
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('switches language in React and forwards it to the game through the bridge', () => {
    const bridge = createGameBridge();
    const onLocaleChanged = vi.fn();
    bridge.toGame.on('localeChanged', onLocaleChanged);
    renderApp(bridge, 'site');
    fireEvent.click(screen.getByRole('combobox', { name: 'Language' }));
    fireEvent.click(screen.getByRole('option', { name: 'Español' }));
    expect(
      screen.getByText('Un plataformas clásico de desplazamiento lateral por un bosque encantado.'),
    ).toBeInTheDocument();
    expect(onLocaleChanged).toHaveBeenCalledWith({ locale: 'es' });
  });

  it('shows the HUD only while a level is on screen', () => {
    const { bridge } = renderApp();
    act(() => {
      bridge.toUi.emit('hudUpdated', HUD);
    });
    expect(screen.queryByTestId('hud')).not.toBeInTheDocument();
    act(() => {
      bridge.toUi.emit('screenChanged', { screen: 'level' });
    });
    expect(within(screen.getByTestId('hud')).getByText('Mossgate Hollow')).toBeInTheDocument();
    expect(screen.getByTestId('hud-gems')).toHaveTextContent('7');
    expect(screen.getByTestId('hud-score')).toHaveTextContent('1200');
    expect(screen.getByTestId('hud-time')).toHaveTextContent('245');
  });

  it('pauses the game when asked and resumes it from the overlay', () => {
    const bridge = createGameBridge();
    const pause = vi.fn();
    const resume = vi.fn();
    bridge.toGame.on('pauseGame', pause);
    bridge.toGame.on('resumeGame', resume);
    renderApp(bridge);
    act(() => {
      bridge.toUi.emit('pauseRequested', {});
    });
    expect(pause).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(resume).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('pause-overlay')).not.toBeInTheDocument();
  });

  it('announces a cleared level and a game over', () => {
    const { bridge } = renderApp();
    act(() => {
      bridge.toUi.emit('levelCompleted', { position: { world: 1, level: 1 }, score: 9800 });
    });
    expect(screen.getByTestId('level-complete')).toHaveTextContent('Score 9800');
    expect(screen.getByTestId('level-complete')).toHaveTextContent('Sakigus!');
    act(() => {
      bridge.toUi.emit('gameOver', { finalScore: 4100 });
    });
    expect(screen.getByTestId('game-over')).toHaveTextContent('Final score 4100');
  });
});
