import type { ReactNode } from 'react';
import { SUPPORTED_LOCALES, isLocaleCode } from '../../../domain/settings/LocaleCode.ts';
import { useI18n } from '../i18n/I18nContext.tsx';

interface LanguageSelectorProps {
  readonly onLocaleChange: (locale: (typeof SUPPORTED_LOCALES)[number]) => void;
}

export const LanguageSelector = ({ onLocaleChange }: LanguageSelectorProps): ReactNode => {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="language-selector">
      <span>{t('app.languageLabel')}</span>
      <select
        value={locale}
        onChange={(event) => {
          const selected = event.target.value;
          if (!isLocaleCode(selected)) return;
          setLocale(selected);
          onLocaleChange(selected);
        }}
      >
        {SUPPORTED_LOCALES.map((code) => (
          <option key={code} value={code}>
            {t(`app.language.${code}`)}
          </option>
        ))}
      </select>
    </label>
  );
};
