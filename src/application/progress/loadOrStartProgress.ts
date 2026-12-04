import { createInitialProgress, type GameProgress } from '../../domain/progress/GameProgress.ts';
import type { GameSettings } from '../../domain/settings/GameSettings.ts';
import type { SaveGameRepository } from '../ports/SaveGameRepository.ts';

export const loadOrStartProgress = async (
  repository: SaveGameRepository,
  initialSettings: GameSettings,
): Promise<GameProgress> => {
  const stored = await repository.load();
  if (stored !== null) return stored;
  const fresh = createInitialProgress(initialSettings);
  await repository.save(fresh);
  return fresh;
};
