import { describe, expect, it } from 'vitest';
import { createInitialProgress } from '../../domain/progress/GameProgress.ts';
import { DEFAULT_SETTINGS } from '../../domain/settings/GameSettings.ts';
import type { SaveGameRepository } from '../ports/SaveGameRepository.ts';
import { loadOrStartProgress } from './loadOrStartProgress.ts';

const createFakeRepository = (initial: ReturnType<typeof createInitialProgress> | null) => {
  const saved: ReturnType<typeof createInitialProgress>[] = [];
  const repository: SaveGameRepository = {
    load: () => Promise.resolve(initial),
    save: (progress) => {
      saved.push(progress);
      return Promise.resolve();
    },
    clear: () => Promise.resolve(),
  };
  return { repository, saved };
};

describe('loadOrStartProgress', () => {
  it('returns stored progress when one exists', async () => {
    const stored = { ...createInitialProgress(), score: 500 };
    const { repository, saved } = createFakeRepository(stored);
    await expect(loadOrStartProgress(repository, DEFAULT_SETTINGS)).resolves.toBe(stored);
    expect(saved).toHaveLength(0);
  });

  it('starts and saves a new run when nothing is stored', async () => {
    const { repository, saved } = createFakeRepository(null);
    const settings = { ...DEFAULT_SETTINGS, locale: 'es' as const };
    const progress = await loadOrStartProgress(repository, settings);
    expect(progress).toEqual(createInitialProgress(settings));
    expect(saved).toEqual([progress]);
  });
});
