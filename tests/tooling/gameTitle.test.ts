import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GAME_TITLE } from '../../src/domain/gameInfo.ts';

describe('working title', () => {
  it('is the same in the code constant and the README heading', () => {
    const readme = readFileSync(resolve(import.meta.dirname, '..', '..', 'README.md'), 'utf8');
    const heading = readme.split('\n').find((line) => line.startsWith('# '));
    expect(heading).toBe(`# ${GAME_TITLE}`);
  });
});
