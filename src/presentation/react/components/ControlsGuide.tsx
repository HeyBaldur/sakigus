import type { ReactNode } from 'react';
import type { TranslationKey } from '../../../infrastructure/i18n/dictionaries.ts';
import { useI18n } from '../i18n/I18nContext.tsx';

const DiamondKey = ({
  label,
  glow = false,
}: {
  readonly label: string;
  readonly glow?: boolean;
}): ReactNode => (
  <span
    className="grid size-[30px] rotate-45 place-items-center border border-relic/60 bg-gradient-to-br from-night-700 to-night-950 shadow-[inset_0_0_0_1px_rgb(180_240_112/12%),0_3px_0_rgb(0_0_0/45%)] data-[glow=true]:border-moss-400/80 data-[glow=true]:shadow-[inset_0_0_8px_rgb(180_240_112/30%),0_0_12px_rgb(180_240_112/25%)]"
    data-glow={glow}
  >
    <span className="-rotate-45 font-sans text-sm leading-none text-moonlight">{label}</span>
  </span>
);

const DPAD = [
  { label: '↑', cell: 'col-start-2 row-start-1' },
  { label: '←', cell: 'col-start-1 row-start-2' },
  { label: '→', cell: 'col-start-3 row-start-2' },
  { label: '↓', cell: 'col-start-2 row-start-3' },
] as const;

const DPad = (): ReactNode => (
  <div
    aria-hidden="true"
    className="grid shrink-0 grid-cols-[repeat(3,26px)] grid-rows-[repeat(3,26px)] place-items-center"
  >
    {DPAD.map(({ label, cell }) => (
      <span key={label} className={cell}>
        <DiamondKey label={label} glow />
      </span>
    ))}
    <span className="col-start-2 row-start-2 block size-2 rotate-45 bg-relic/70" />
  </div>
);

const ARROW_ACTIONS: readonly { readonly keys: string; readonly action: TranslationKey }[] = [
  { keys: '↑', action: 'control.jump' },
  { keys: '↓', action: 'control.fastFall' },
  { keys: '← →', action: 'control.move' },
];

const BUTTON_ACTIONS: readonly {
  readonly key: TranslationKey | 'Z';
  readonly action: TranslationKey;
  readonly combo?: boolean;
}[] = [
  { key: 'key.shift', action: 'control.run', combo: true },
  { key: 'Z', action: 'control.shoot' },
  { key: 'key.space', action: 'control.pause' },
];

const RuneKey = ({ label }: { readonly label: string }): ReactNode => (
  <span className="rune-tag inline-grid min-w-12 place-items-center bg-relic/55 p-px">
    <span className="rune-tag grid w-full place-items-center bg-gradient-to-b from-night-700 to-night-950 px-3.5 py-1 font-sans text-xs leading-none text-moonlight">
      {label}
    </span>
  </span>
);

interface ControlsGuideProps {
  readonly layout: 'card' | 'bar';
}

export const ControlsGuide = ({ layout }: ControlsGuideProps): ReactNode => {
  const { t } = useI18n();
  const card = layout === 'card';
  return (
    <div
      role="group"
      aria-label={t('panel.controls')}
      className={card ? 'grid gap-3' : 'flex flex-wrap items-center gap-x-6 gap-y-2'}
    >
      <div className="flex items-center gap-4">
        <DPad />
        <ul className="m-0 grid list-none gap-1 p-0 text-sm">
          {ARROW_ACTIONS.map(({ keys, action }) => (
            <li key={action} className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="w-7 font-sans text-xs text-moss-400">{keys}</span>
              <span className="text-mist">{t(action)}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul
        className={`m-0 list-none p-0 ${card ? 'grid grid-cols-3 gap-2 border-t border-relic/15 pt-3' : 'flex items-center gap-4'}`}
      >
        {BUTTON_ACTIONS.map(({ key, action, combo }) => (
          <li key={action} className="flex flex-col items-center gap-1 text-center">
            <RuneKey label={key === 'Z' ? key : t(key)} />
            <span className="text-xs whitespace-nowrap text-mist">
              {t(action)}
              {combo === true && <span className="font-sans text-moss-400"> + ← →</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
