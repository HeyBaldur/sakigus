export const SUPPORTED_LOCALES = ['en', 'es'] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: LocaleCode = 'en';

export const isLocaleCode = (candidate: unknown): candidate is LocaleCode =>
  typeof candidate === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(candidate);
