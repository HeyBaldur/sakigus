import { describe, expect, it } from 'vitest';
import { detectLocale } from './detectLocale.ts';

describe('detectLocale', () => {
  it.each([
    [['es-ES', 'en'], 'es'],
    [['fr-FR', 'en-GB'], 'en'],
    [['de'], 'en'],
    [[], 'en'],
  ])('maps %j to %s', (languages, expected) => {
    expect(detectLocale(languages)).toBe(expected);
  });
});
