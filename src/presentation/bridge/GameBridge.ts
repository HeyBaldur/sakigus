import type { LevelPosition } from '../../domain/progress/GameProgress.ts';
import type { PowerLevel } from '../../domain/run/RunState.ts';
import type { LocaleCode } from '../../domain/settings/LocaleCode.ts';
import { TypedEventBus } from './TypedEventBus.ts';

export type ScreenKey = 'title' | 'level';

export interface HudSnapshot {
  readonly world: number;
  readonly levelNameKey: string;
  readonly score: number;
  readonly gems: number;
  readonly lives: number;
  readonly secondsLeft: number;
  readonly power: PowerLevel;
}

export interface GameToUiEvents extends Record<string, unknown> {
  sceneReady: { readonly sceneKey: string };
  screenChanged: { readonly screen: ScreenKey };
  hudUpdated: HudSnapshot;
  pauseRequested: Readonly<Record<string, never>>;
  levelCompleted: { readonly position: LevelPosition; readonly score: number };
  continueReady: Readonly<Record<string, never>>;
  lifeLost: { readonly livesLeft: number };
  gameOver: { readonly finalScore: number };
}

export interface UiToGameCommands extends Record<string, unknown> {
  localeChanged: { readonly locale: LocaleCode };
  pauseGame: Readonly<Record<string, never>>;
  resumeGame: Readonly<Record<string, never>>;
}

export interface GameBridge {
  readonly toUi: TypedEventBus<GameToUiEvents>;
  readonly toGame: TypedEventBus<UiToGameCommands>;
}

export const createGameBridge = (): GameBridge => ({
  toUi: new TypedEventBus<GameToUiEvents>(),
  toGame: new TypedEventBus<UiToGameCommands>(),
});
