import { describe, expect, it } from 'vitest';
import { createInitialProgress } from '../../domain/progress/GameProgress.ts';
import { InMemorySaveGameRepository } from './InMemorySaveGameRepository.ts';

describe('InMemorySaveGameRepository', () => {
  it('starts empty', async () => {
    await expect(new InMemorySaveGameRepository().load()).resolves.toBeNull();
  });

  it('returns an equal but detached copy of the saved progress', async () => {
    const repository = new InMemorySaveGameRepository();
    const progress = createInitialProgress();
    await repository.save(progress);
    const loaded = await repository.load();
    expect(loaded).toEqual(progress);
    expect(loaded).not.toBe(progress);
  });

  it('forgets progress after clear', async () => {
    const repository = new InMemorySaveGameRepository();
    await repository.save(createInitialProgress());
    await repository.clear();
    await expect(repository.load()).resolves.toBeNull();
  });
});
