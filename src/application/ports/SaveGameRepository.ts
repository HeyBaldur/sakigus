import type { GameProgress } from '../../domain/progress/GameProgress.ts';

export interface SaveGameRepository {
  load(): Promise<GameProgress | null>;
  save(progress: GameProgress): Promise<void>;
  clear(): Promise<void>;
}
