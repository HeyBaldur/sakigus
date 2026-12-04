import { isLocaleCode } from '../settings/LocaleCode.ts';
import type { GameSettings } from '../settings/GameSettings.ts';
import { failure, success, type Result } from '../shared/Result.ts';
import {
  GAME_PROGRESS_SCHEMA_VERSION,
  type GameProgress,
  type LevelPosition,
} from './GameProgress.ts';

export const WORLD_COUNT = 5;
export const LEVELS_PER_WORLD = 4;

type UnknownRecord = Readonly<Record<string, unknown>>;

const isRecord = (candidate: unknown): candidate is UnknownRecord =>
  typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate);

const isIntegerInRange = (candidate: unknown, min: number, max: number): candidate is number =>
  Number.isInteger(candidate) && (candidate as number) >= min && (candidate as number) <= max;

const isUnitInterval = (candidate: unknown): candidate is number =>
  typeof candidate === 'number' && candidate >= 0 && candidate <= 1;

const isLevelPosition = (candidate: unknown): candidate is LevelPosition =>
  isRecord(candidate) &&
  isIntegerInRange(candidate['world'], 1, WORLD_COUNT) &&
  isIntegerInRange(candidate['level'], 1, LEVELS_PER_WORLD);

const isGameSettings = (candidate: unknown): candidate is GameSettings =>
  isRecord(candidate) &&
  isLocaleCode(candidate['locale']) &&
  isUnitInterval(candidate['musicVolume']) &&
  isUnitInterval(candidate['effectsVolume']) &&
  typeof candidate['reduceScreenShake'] === 'boolean' &&
  typeof candidate['reduceFlashes'] === 'boolean';

const isStringList = (candidate: unknown): candidate is readonly string[] =>
  Array.isArray(candidate) && candidate.every((entry) => typeof entry === 'string');

export type ProgressValidationError =
  | 'not-an-object'
  | 'unsupported-schema-version'
  | 'invalid-position'
  | 'invalid-lives'
  | 'invalid-score'
  | 'invalid-secrets'
  | 'invalid-settings';

const MAX_LIVES = 99;

export const validateGameProgress = (
  candidate: unknown,
): Result<GameProgress, ProgressValidationError> => {
  if (!isRecord(candidate)) return failure('not-an-object');
  if (candidate['schemaVersion'] !== GAME_PROGRESS_SCHEMA_VERSION) {
    return failure('unsupported-schema-version');
  }
  if (!isLevelPosition(candidate['position'])) return failure('invalid-position');
  if (!isIntegerInRange(candidate['lives'], 0, MAX_LIVES)) return failure('invalid-lives');
  if (!isIntegerInRange(candidate['score'], 0, Number.MAX_SAFE_INTEGER)) {
    return failure('invalid-score');
  }
  if (!isStringList(candidate['foundSecretIds'])) return failure('invalid-secrets');
  if (!isGameSettings(candidate['settings'])) return failure('invalid-settings');
  return success({
    schemaVersion: GAME_PROGRESS_SCHEMA_VERSION,
    position: candidate['position'],
    lives: candidate['lives'],
    score: candidate['score'],
    foundSecretIds: [...candidate['foundSecretIds']],
    settings: candidate['settings'],
  });
};
