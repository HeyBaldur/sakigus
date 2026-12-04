import { describe, expect, it } from 'vitest';
import { isLocaleCode } from './LocaleCode.ts';

describe('isLocaleCode', () => {
  it.each([
    ['en', true],
    ['es', true],
    ['fr', false],
    [42, false],
  ])('classifies %s as %s', (candidate, expected) => {
    expect(isLocaleCode(candidate)).toBe(expected);
  });
});
