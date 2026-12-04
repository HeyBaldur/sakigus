import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES } from '../../domain/settings/LocaleCode.ts';
import { DictionaryTranslator } from './DictionaryTranslator.ts';
import { DICTIONARIES, type Dictionary } from './dictionaries.ts';

describe('DictionaryTranslator', () => {
  it('translates a key in each supported locale', () => {
    expect(new DictionaryTranslator('en').translate('app.languageLabel')).toBe('Language');
    expect(new DictionaryTranslator('es').translate('app.languageLabel')).toBe('Idioma');
  });

  it('interpolates named parameters and leaves unknown placeholders untouched', () => {
    const dictionary = { ...DICTIONARIES.en, 'app.tagline': '{name} has {lives} lives {unknown}' };
    const dictionaries: Record<'en' | 'es', Dictionary> = { en: dictionary, es: DICTIONARIES.es };
    const translator = new DictionaryTranslator('en', dictionaries);
    expect(translator.translate('app.tagline', { name: 'Intern', lives: 3 })).toBe(
      'Intern has 3 lives {unknown}',
    );
  });

  it('keeps every locale with exactly the same keys and no empty strings', () => {
    const englishKeys = Object.keys(DICTIONARIES.en).sort();
    for (const locale of SUPPORTED_LOCALES) {
      const dictionary = DICTIONARIES[locale];
      expect(Object.keys(dictionary).sort()).toEqual(englishKeys);
      expect(Object.values(dictionary).every((text) => text.trim().length > 0)).toBe(true);
    }
  });
});
