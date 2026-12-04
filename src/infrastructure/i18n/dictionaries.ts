import type { LocaleCode } from '../../domain/settings/LocaleCode.ts';
import english from '../../../content/locales/en.json';
import spanish from '../../../content/locales/es.json';

export type TranslationKey = keyof typeof english;

export type Dictionary = Readonly<Record<TranslationKey, string>>;

export const DICTIONARIES: Readonly<Record<LocaleCode, Dictionary>> = {
  en: english,
  es: spanish,
};
