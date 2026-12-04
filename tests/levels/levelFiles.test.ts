import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTiledLevel } from '../../src/domain/level/parseTiledLevel.ts';
import { createJumpEnvelope } from '../../src/domain/level/jumpEnvelope.ts';
import { validateLevel } from '../../src/domain/level/validateLevel.ts';
import { MOVEMENT_TUNING } from '../../src/domain/player/movementTuning.values.ts';
import english from '../../content/locales/en.json';

const levelsDirectory = resolve(import.meta.dirname, '..', '..', 'content', 'levels');
const docsDirectory = resolve(import.meta.dirname, '..', '..', 'docs', 'levels');
const levelFiles = readdirSync(levelsDirectory).filter((entry) => entry.endsWith('.json'));
const envelope = createJumpEnvelope(MOVEMENT_TUNING);

describe('level content', () => {
  it('has at least one level', () => {
    expect(levelFiles.length).toBeGreaterThan(0);
  });

  describe.each(levelFiles)('%s', (fileName) => {
    const parsed = parseTiledLevel(
      JSON.parse(readFileSync(join(levelsDirectory, fileName), 'utf8')),
    );

    it('matches the level schema', () => {
      expect(parsed.ok ? 'valid' : parsed.error).toBe('valid');
    });

    it('is completable with the current jump tuning and has reachable secrets', () => {
      if (!parsed.ok) return;
      expect(validateLevel(parsed.value, envelope)).toEqual([]);
    });

    it('uses its file name as level id and has a level sheet and a translated name', () => {
      if (!parsed.ok) return;
      expect(fileName).toBe(`${parsed.value.levelId}.json`);
      expect(readdirSync(docsDirectory)).toContain(`${parsed.value.levelId}.md`);
      expect(Object.keys(english)).toContain(parsed.value.nameKey);
    });
  });
});
