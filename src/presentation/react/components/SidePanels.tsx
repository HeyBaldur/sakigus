import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { RuneGem, RuneHeading } from './RuneFrame.tsx';

export const Chronicle = (): ReactNode => {
  const { t } = useI18n();
  return (
    <section className="flex h-full min-h-0 flex-col">
      <RuneHeading>{t('panel.chronicle')}</RuneHeading>
      <p className="m-0 mb-3 font-display text-sm tracking-wide text-relic">{t('lore.chapter')}</p>
      <div className="rune-scroll -mr-2 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto pr-2 text-[0.95rem] leading-relaxed text-mist">
        <p className="m-0 first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:leading-[0.8] first-letter:text-moss-400">
          {t('lore.p1')}
        </p>
        <p className="m-0">{t('lore.p2')}</p>
        <p className="m-0">{t('lore.p3')}</p>
      </div>
      <div aria-hidden="true" className="flex items-center gap-3 pt-3">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-relic/50" />
        <RuneGem className="size-2" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-relic/50" />
      </div>
    </section>
  );
};

const STOPS = [
  { label: '1-1', current: true },
  { label: '1-2', current: false },
  { label: '1-3', current: false },
  { label: '1-4', current: false, guardian: true },
] as const;

export const Journey = (): ReactNode => {
  const { t } = useI18n();
  return (
    <section>
      <RuneHeading>{t('panel.quest')}</RuneHeading>
      <p className="m-0 font-display text-2xl text-moonlight">{t('level.w1l1.name')}</p>
      <p className="m-0 mt-1 mb-3 text-sm leading-snug text-mist">{t('app.objective')}</p>
      <ol
        aria-label={t('panel.journey')}
        className="relative m-0 grid list-none gap-1.5 border-t border-relic/15 p-0 pt-3 pl-1"
      >
        <span
          aria-hidden="true"
          className="absolute top-6 bottom-3 left-[11px] w-px bg-gradient-to-b from-moss-400/70 to-relic/20"
        />
        {STOPS.map((stop) => (
          <li key={stop.label} className="relative flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`grid size-4 shrink-0 rotate-45 place-items-center border ${stop.current ? 'border-moss-400 bg-moss-400/25 motion-safe:animate-shimmer' : 'border-relic/40 bg-night-900'}`}
            />
            <span className="font-display text-base text-moonlight">{stop.label}</span>
            <span className={`text-sm ${stop.current ? 'text-moss-400' : 'text-mist/70'}`}>
              {stop.current
                ? `${t('level.w1l1.name')} · ${t('journey.current')}`
                : 'guardian' in stop
                  ? `${t('journey.guardian')} · ${t('journey.locked')}`
                  : t('journey.locked')}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
};
