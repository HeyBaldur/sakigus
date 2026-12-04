import { DEFAULT_SETTINGS, type GameSettings } from '../settings/GameSettings.ts';

export const GAME_PROGRESS_SCHEMA_VERSION = 1;

export const STARTING_LIVES = 3;

export interface LevelPosition {
  readonly world: number;
  readonly level: number;
}

export interface GameProgress {
  readonly schemaVersion: typeof GAME_PROGRESS_SCHEMA_VERSION;
  readonly position: LevelPosition;
  readonly lives: number;
  readonly score: number;
  readonly foundSecretIds: readonly string[];
  readonly settings: GameSettings;
}

export const createInitialProgress = (settings: GameSettings = DEFAULT_SETTINGS): GameProgress => ({
  schemaVersion: GAME_PROGRESS_SCHEMA_VERSION,
  position: { world: 1, level: 1 },
  lives: STARTING_LIVES,
  score: 0,
  foundSecretIds: [],
  settings,
});
