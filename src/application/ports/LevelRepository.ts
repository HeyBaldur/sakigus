import type { LevelDefinition } from '../../domain/level/LevelDefinition.ts';
import type { Result } from '../../domain/shared/Result.ts';

export interface LevelRepository {
  readonly levelIds: readonly string[];
  load(levelId: string): Result<LevelDefinition, string>;
}
