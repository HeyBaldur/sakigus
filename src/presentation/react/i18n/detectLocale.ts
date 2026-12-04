import {
  DEFAULT_LOCALE,
  isLocaleCode,
  type LocaleCode,
} from '../../../domain/settings/LocaleCode.ts';

export const detectLocale = (preferredLanguages: readonly string[]): LocaleCode => {
  for (const language of preferredLanguages) {
    const primarySubtag = language.toLowerCase().split('-')[0];
    if (isLocaleCode(primarySubtag)) return primarySubtag;
  }
  return DEFAULT_LOCALE;
};
