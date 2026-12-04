import type { SaveGameRepository } from '../../application/ports/SaveGameRepository.ts';
import type { GameProgress } from '../../domain/progress/GameProgress.ts';
import {
  deserializeGameProgress,
  serializeGameProgress,
} from '../../domain/progress/serializeGameProgress.ts';

export class InMemorySaveGameRepository implements SaveGameRepository {
  private snapshot: string | null = null;

  load(): Promise<GameProgress | null> {
    if (this.snapshot === null) return Promise.resolve(null);
    const restored = deserializeGameProgress(this.snapshot);
    return Promise.resolve(restored.ok ? restored.value : null);
  }

  save(progress: GameProgress): Promise<void> {
    this.snapshot = serializeGameProgress(progress);
    return Promise.resolve();
  }

  clear(): Promise<void> {
    this.snapshot = null;
    return Promise.resolve();
  }
}
