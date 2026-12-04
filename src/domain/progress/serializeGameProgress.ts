import { failure, type Result } from '../shared/Result.ts';
import type { GameProgress } from './GameProgress.ts';
import { validateGameProgress, type ProgressValidationError } from './validateGameProgress.ts';

export const serializeGameProgress = (progress: GameProgress): string => JSON.stringify(progress);

export const deserializeGameProgress = (
  serialized: string,
): Result<GameProgress, ProgressValidationError | 'malformed-json'> => {
  try {
    return validateGameProgress(JSON.parse(serialized));
  } catch {
    return failure('malformed-json');
  }
};
