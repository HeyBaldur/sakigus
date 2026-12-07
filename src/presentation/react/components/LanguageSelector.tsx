import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  SUPPORTED_LOCALES,
  isLocaleCode,
  type LocaleCode,
} from '../../../domain/settings/LocaleCode.ts';
import { useI18n } from '../i18n/I18nContext.tsx';

interface LanguageSelectorProps {
  readonly onLocaleChange: (locale: LocaleCode) => void;
}

export const LanguageSelector = ({ onLocaleChange }: LanguageSelectorProps): ReactNode => {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(SUPPORTED_LOCALES.indexOf(locale));
  const root = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent): void => {
      if (root.current !== null && !root.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const choose = (code: string): void => {
    setOpen(false);
    if (!isLocaleCode(code) || code === locale) return;
    setLocale(code);
    onLocaleChange(code);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const last = SUPPORTED_LOCALES.length - 1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) {
        setActive(SUPPORTED_LOCALES.indexOf(locale));
        setOpen(true);
        return;
      }
      setActive((index) =>
        event.key === 'ArrowDown' ? Math.min(last, index + 1) : Math.max(0, index - 1),
      );
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault();
      event.stopPropagation();
      choose(SUPPORTED_LOCALES[active] ?? locale);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div ref={root} className="language-selector relative flex items-center gap-3 text-sm">
      <span id={labelId} className="text-mist">
        {t('app.languageLabel')}
      </span>
      <button
        type="button"
        role="combobox"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${String(active)}` : undefined}
        onClick={() => {
          setActive(SUPPORTED_LOCALES.indexOf(locale));
          setOpen((value) => !value);
        }}
        onKeyDown={onKeyDown}
        className="group rune-tag cursor-pointer bg-relic/60 p-px transition duration-200 hover:bg-moss-400 focus-visible:bg-moonlight focus-visible:outline-none active:scale-95"
      >
        <span className="rune-tag flex min-w-36 items-center justify-between gap-3 bg-gradient-to-b from-night-700 to-night-900 py-1.5 pr-5 pl-6 font-display text-base text-moonlight">
          {t(`app.language.${locale}`)}
          <span
            aria-hidden="true"
            className={`block size-2 border-r-2 border-b-2 border-moss-400 transition-transform duration-300 ${open ? '-rotate-135 translate-y-0.5' : 'rotate-45 -translate-y-0.5'}`}
          />
        </span>
      </button>
      <div
        className={`chamfer rune-border absolute top-full right-0 z-30 mt-2 min-w-44 origin-top p-[1.5px] transition duration-200 ease-out motion-reduce:transition-none ${open ? 'visible scale-y-100 opacity-100' : 'invisible -translate-y-1 scale-y-90 opacity-0'}`}
        style={{ ['--cut' as string]: '10px' }}
      >
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          className="chamfer rune-fill m-0 list-none p-1.5"
          style={{ ['--cut' as string]: '9.4px' }}
        >
          {SUPPORTED_LOCALES.map((code, index) => (
            <li
              key={code}
              id={`${listId}-${String(index)}`}
              role="option"
              aria-selected={code === locale}
              onPointerEnter={() => {
                setActive(index);
              }}
              onClick={() => {
                choose(code);
              }}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 font-display text-base transition-colors duration-150 ${index === active ? 'bg-haze-700/70 text-moonlight' : 'text-mist'}`}
            >
              <span
                aria-hidden="true"
                className={`block size-2 rotate-45 border border-relic/70 transition ${code === locale ? 'bg-moss-400 shadow-[0_0_8px_rgb(180_240_112/80%)]' : 'bg-transparent'}`}
              />
              {t(`app.language.${code}`)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
