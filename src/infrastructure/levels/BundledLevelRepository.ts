import type { LevelRepository } from '../../application/ports/LevelRepository.ts';
import type { LevelDefinition } from '../../domain/level/LevelDefinition.ts';
import { parseTiledLevel } from '../../domain/level/parseTiledLevel.ts';
import { failure, type Result } from '../../domain/shared/Result.ts';

const LEVEL_FILES = import.meta.glob<unknown>('../../../content/levels/*.json', {
  eager: true,
  import: 'default',
});

const levelIdFromPath = (path: string): string =>
  path.slice(path.lastIndexOf('/') + 1, -'.json'.length);

export class BundledLevelRepository implements LevelRepository {
  private readonly sources: ReadonlyMap<string, unknown>;

  constructor(sources: Readonly<Record<string, unknown>> = LEVEL_FILES) {
    this.sources = new Map(
      Object.entries(sources).map(([path, data]) => [levelIdFromPath(path), data]),
    );
  }

  get levelIds(): readonly string[] {
    return [...this.sources.keys()].sort();
  }

  load(levelId: string): Result<LevelDefinition, string> {
    const source = this.sources.get(levelId);
    if (source === undefined) return failure(`level ${levelId} does not exist`);
    return parseTiledLevel(source);
  }
}
