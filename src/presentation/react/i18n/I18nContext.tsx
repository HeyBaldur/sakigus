import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { LocaleCode } from '../../../domain/settings/LocaleCode.ts';
import { DictionaryTranslator } from '../../../infrastructure/i18n/DictionaryTranslator.ts';
import type { TranslationKey } from '../../../infrastructure/i18n/dictionaries.ts';
import type { TranslationParams } from '../../../application/ports/Translator.ts';

interface I18nValue {
  readonly locale: LocaleCode;
  readonly setLocale: (locale: LocaleCode) => void;
  readonly t: (key: TranslationKey, params?: TranslationParams) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

interface I18nProviderProps {
  readonly initialLocale: LocaleCode;
  readonly children: ReactNode;
}

export const I18nProvider = ({ initialLocale, children }: I18nProviderProps): ReactNode => {
  const [locale, setLocale] = useState<LocaleCode>(initialLocale);
  const value = useMemo<I18nValue>(() => {
    const translator = new DictionaryTranslator(locale);
    return {
      locale,
      setLocale,
      t: (key, params) => translator.translate(key, params),
    };
  }, [locale]);
  return <I18nContext value={value}>{children}</I18nContext>;
};

export const useI18n = (): I18nValue => {
  const value = useContext(I18nContext);
  if (value === null) throw new Error('useI18n must be used inside I18nProvider');
  return value;
};
