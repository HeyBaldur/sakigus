import type { TranslationParams, Translator } from '../../application/ports/Translator.ts';
import type { LocaleCode } from '../../domain/settings/LocaleCode.ts';
import { DICTIONARIES, type Dictionary, type TranslationKey } from './dictionaries.ts';

const PLACEHOLDER_PATTERN = /\{(\w+)\}/g;

const interpolate = (template: string, params: TranslationParams): string =>
  template.replace(PLACEHOLDER_PATTERN, (placeholder, name: string) =>
    name in params ? String(params[name]) : placeholder,
  );

export class DictionaryTranslator implements Translator<TranslationKey> {
  readonly locale: LocaleCode;
  private readonly dictionary: Dictionary;

  constructor(
    locale: LocaleCode,
    dictionaries: Readonly<Record<LocaleCode, Dictionary>> = DICTIONARIES,
  ) {
    this.locale = locale;
    this.dictionary = dictionaries[locale];
  }

  translate(key: TranslationKey, params: TranslationParams = {}): string {
    return interpolate(this.dictionary[key], params);
  }
}
