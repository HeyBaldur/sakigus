import { describe, expect, it } from 'vitest';
import { createInitialProgress } from './GameProgress.ts';
import { deserializeGameProgress, serializeGameProgress } from './serializeGameProgress.ts';

describe('game progress serialization', () => {
  it('round trips through JSON without losing data', () => {
    const progress = { ...createInitialProgress(), score: 1200, foundSecretIds: ['1-2-shaft'] };
    expect(deserializeGameProgress(serializeGameProgress(progress))).toEqual({
      ok: true,
      value: progress,
    });
  });

  it('reports malformed JSON', () => {
    expect(deserializeGameProgress('{not json')).toEqual({ ok: false, error: 'malformed-json' });
  });
});
