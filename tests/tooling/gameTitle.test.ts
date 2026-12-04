import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GAME_TITLE } from '../../src/domain/gameInfo.ts';

describe('working title', () => {
  it('is the same in the code constant and the README heading', () => {
    const readme = readFileSync(resolve(import.meta.dirname, '..', '..', 'README.md'), 'utf8');
    expect(readme.split('\n')[0]).toBe(`# ${GAME_TITLE}`);
  });
});
