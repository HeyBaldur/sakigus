import { describe, expect, it } from 'vitest';
import { createInitialProgress, GAME_PROGRESS_SCHEMA_VERSION } from './GameProgress.ts';
import { validateGameProgress } from './validateGameProgress.ts';

const validProgress = createInitialProgress();

describe('validateGameProgress', () => {
  it('accepts a freshly created progress', () => {
    expect(validateGameProgress(validProgress)).toEqual({ ok: true, value: validProgress });
  });

  it.each([
    ['not-an-object', null],
    ['not-an-object', []],
    [
      'unsupported-schema-version',
      { ...validProgress, schemaVersion: GAME_PROGRESS_SCHEMA_VERSION + 1 },
    ],
    ['invalid-position', { ...validProgress, position: { world: 6, level: 1 } }],
    ['invalid-position', { ...validProgress, position: { world: 1, level: 0 } }],
    ['invalid-lives', { ...validProgress, lives: -1 }],
    ['invalid-lives', { ...validProgress, lives: 1.5 }],
    ['invalid-score', { ...validProgress, score: -10 }],
    ['invalid-secrets', { ...validProgress, foundSecretIds: [1] }],
    [
      'invalid-settings',
      { ...validProgress, settings: { ...validProgress.settings, locale: 'fr' } },
    ],
    [
      'invalid-settings',
      { ...validProgress, settings: { ...validProgress.settings, musicVolume: 2 } },
    ],
  ])('rejects with %s', (expectedError, candidate) => {
    expect(validateGameProgress(candidate)).toEqual({ ok: false, error: expectedError });
  });

  it('returns a copy of the secret list instead of the original reference', () => {
    const secrets = ['1-1-vent'];
    const result = validateGameProgress({ ...validProgress, foundSecretIds: secrets });
    expect(result.ok && result.value.foundSecretIds).not.toBe(secrets);
  });
});
