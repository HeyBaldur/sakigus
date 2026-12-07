import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { MusicTrack, SoundCue } from './application/ports/AudioPlayer.ts';
import { GAME_TITLE } from './domain/gameInfo.ts';
import type { GameAction } from './domain/input/GameAction.ts';
import { DEFAULT_GAMEPAD_BINDINGS, DEFAULT_KEY_BINDINGS } from './domain/input/InputBindings.ts';
import { WebAudioPlayer } from './infrastructure/audio/WebAudioPlayer.ts';
import { CompositeInputSource } from './infrastructure/input/CompositeInputSource.ts';
import { GamepadInputSource } from './infrastructure/input/GamepadInputSource.ts';
import { ScriptedInputSource } from './infrastructure/input/ScriptedInputSource.ts';
import { KeyboardInputSource } from './infrastructure/input/KeyboardInputSource.ts';
import { BundledLevelRepository } from './infrastructure/levels/BundledLevelRepository.ts';
import { createGameBridge } from './presentation/bridge/GameBridge.ts';
import { CUTE_FONT_PROBE, GAME_FONT_PROBE } from './presentation/gameFont.ts';
import { createGame } from './presentation/phaser/createGame.ts';
import type { HeroProbe } from './presentation/phaser/GameHandle.ts';
import { App, type GameServices } from './presentation/react/App.tsx';
import { detectLocale } from './presentation/react/i18n/detectLocale.ts';
import '@fontsource-variable/grenze-gotisch';
import '@fontsource-variable/fredoka';
import './presentation/react/styles/app.css';
import './presentation/react/styles/tokens.css';
import './presentation/react/styles/global.css';

declare global {
  interface Window {
    heroProbe?: HeroProbe;
    autopilot?: (probe: HeroProbe | undefined) => readonly GameAction[];
  }
}

const rootElement = document.getElementById('root');
if (rootElement === null) throw new Error('Root element #root is missing from index.html');

const initialLocale = detectLocale(navigator.languages);
document.title = GAME_TITLE;
document.documentElement.lang = initialLocale;

const loadRecordedAudio = async (name: string): Promise<ArrayBuffer | undefined> => {
  const response = await fetch(`${import.meta.env.BASE_URL}assets/vendor/audio/${name}.mp3`);
  const type = response.headers.get('content-type') ?? '';
  return response.ok && type.startsWith('audio') ? response.arrayBuffer() : undefined;
};

const TRACK_FILES: Readonly<Record<MusicTrack, string>> = { title: 'forest', forest: 'forest' };

const loadRecordedTrack = (track: MusicTrack): Promise<ArrayBuffer | undefined> =>
  loadRecordedAudio(TRACK_FILES[track]);

const RECORDED_EFFECTS: readonly SoundCue[] = ['cast'];

const searchParams = new URLSearchParams(window.location.search);
const probeEnabled = searchParams.has('probe');

const services: GameServices = {
  levels: new BundledLevelRepository(),
  audio: new WebAudioPlayer(undefined, loadRecordedTrack, {
    cues: RECORDED_EFFECTS,
    load: (cue) => loadRecordedAudio(`sfx-${cue}`),
  }),
  createInput: () =>
    new CompositeInputSource([
      new KeyboardInputSource(window, DEFAULT_KEY_BINDINGS),
      new GamepadInputSource(() => navigator.getGamepads(), DEFAULT_GAMEPAD_BINDINGS),
      ...(probeEnabled
        ? [new ScriptedInputSource(() => window.autopilot?.(window.heroProbe) ?? [])]
        : []),
    ]),
  ...(probeEnabled
    ? {
        reportHero: (probe: HeroProbe) => {
          window.heroProbe = probe;
        },
      }
    : {}),
};

await Promise.all(
  [GAME_FONT_PROBE, CUTE_FONT_PROBE].map((probe) => document.fonts.load(probe)),
).catch(() => []);

createRoot(rootElement).render(
  <StrictMode>
    <App
      bridge={createGameBridge()}
      gameFactory={createGame}
      initialLocale={initialLocale}
      services={services}
      layout={searchParams.has('site') ? 'site' : 'game'}
    />
  </StrictMode>,
);
