import type { ReactNode } from 'react';
import { DICTIONARIES, type TranslationKey } from '../../../infrastructure/i18n/dictionaries.ts';
import type { HudSnapshot } from '../../bridge/GameBridge.ts';
import { useI18n } from '../i18n/I18nContext.tsx';

const ICON_PATH = 'assets/generated/forest';
const LOW_TIME_SECONDS = 60;

const isTranslationKey = (candidate: string): candidate is TranslationKey =>
  candidate in DICTIONARIES.en;

const formatTime = (seconds: number): string => String(Math.max(0, seconds)).padStart(3, '0');

type Tone = 'rose' | 'teal' | 'gold' | 'moss' | 'ember';

const TONES: Readonly<Record<Tone, { readonly bubble: string; readonly rim: string }>> = {
  rose: {
    bubble: 'bg-[radial-gradient(circle_at_35%_28%,#ffd0da,#ff7a98_55%,#c43d63)]',
    rim: 'shadow-[0_0_0_0.07em_#123726,0_0.25em_0.5em_rgb(0_0_0/40%)]',
  },
  teal: {
    bubble: 'bg-[radial-gradient(circle_at_35%_28%,#d2fff4,#5fdcc4_55%,#1f8f86)]',
    rim: 'shadow-[0_0_0_0.07em_#123726,0_0.25em_0.5em_rgb(0_0_0/40%)]',
  },
  gold: {
    bubble: 'bg-[radial-gradient(circle_at_35%_28%,#fff2c2,#f6c14c_55%,#c9821c)]',
    rim: 'shadow-[0_0_0_0.07em_#123726,0_0.25em_0.5em_rgb(0_0_0/40%)]',
  },
  moss: {
    bubble: 'bg-[radial-gradient(circle_at_35%_28%,#d8ffb0,#86cc45_50%,#3f8a1f)]',
    rim: 'shadow-[0_0_0_0.07em_#123726,0_0.25em_0.5em_rgb(0_0_0/40%)]',
  },
  ember: {
    bubble: 'bg-[radial-gradient(circle_at_35%_28%,#ffe0c2,#ff9a4d_55%,#cc4f1d)]',
    rim: 'shadow-[0_0_0_0.07em_#123726,0_0.25em_0.5em_rgb(0_0_0/40%)]',
  },
};

const Gloss = (): ReactNode => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-[18%] top-[8%] h-[36%] rounded-full bg-gradient-to-b from-white/70 to-white/0"
  />
);

const Hourglass = (): ReactNode => (
  <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true">
    <path
      d="M6 2.5h12a1 1 0 0 1 0 2h-.6c-.4 3.3-2 5.1-3.8 7.5 1.8 2.4 3.4 4.2 3.8 7.5h.6a1 1 0 0 1 0 2H6a1 1 0 0 1 0-2h.6c.4-3.3 2-5.1 3.8-7.5C8.6 9.6 7 7.8 6.6 4.5H6a1 1 0 0 1 0-2z"
      fill="#fff8e6"
      stroke="#5b3410"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path d="M12 14c1.5 1.8 2.7 3.3 3.2 5.5H8.8C9.3 17.3 10.5 15.8 12 14z" fill="#f2a63f" />
    <path d="M9.4 6.2h5.2c-.6 1.4-1.5 2.4-2.6 3.7-1.1-1.3-2-2.3-2.6-3.7z" fill="#f2a63f" />
  </svg>
);

interface StatProps {
  readonly label: string;
  readonly value: string;
  readonly testId: string;
  readonly icon: ReactNode;
  readonly tone: Tone;
  readonly iconMotion?: string;
  readonly shine?: boolean;
  readonly warn?: boolean;
}

const Stat = ({
  label,
  value,
  testId,
  icon,
  tone,
  iconMotion = '',
  shine = false,
  warn = false,
}: StatProps): ReactNode => (
  <div className="flex items-center" title={label}>
    <span
      className={`relative z-10 grid size-[2.7em] shrink-0 place-items-center overflow-hidden rounded-full border-[0.22em] border-white ${TONES[tone].bubble} ${TONES[tone].rim}`}
    >
      <span className={`relative grid size-[1.7em] place-items-center ${iconMotion}`}>{icon}</span>
      <Gloss />
      {shine && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-sweep"
        />
      )}
    </span>
    <span
      className={`relative -ml-[0.9em] flex h-[2em] w-[7.2em] items-center rounded-r-full border-[0.14em] border-l-0 border-white bg-gradient-to-b pr-[1em] pl-[1.3em] shadow-[0_0.16em_0_#0a2116,0_0.3em_0.6em_rgb(0_0_0/35%)] ${warn ? 'from-[#8a3a17] via-[#6b2a10] to-[#4f1d0a]' : 'from-[#2c6b4f] via-[#1b4a35] to-[#123726]'}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[0.6em] top-[0.12em] h-[38%] rounded-full bg-gradient-to-b from-white/30 to-white/0"
      />
      <span className="sr-only">{label} </span>
      <span
        key={value}
        data-testid={testId}
        className="relative inline-block font-cute text-[1.15em] leading-none font-bold tabular-nums text-white [text-shadow:0_0.09em_0_#0b2418] motion-safe:animate-bump"
      >
        {value}
      </span>
    </span>
  </div>
);

interface HudProps {
  readonly snapshot: HudSnapshot;
}

export const Hud = ({ snapshot }: HudProps): ReactNode => {
  const { t } = useI18n();
  const levelName = isTranslationKey(snapshot.levelNameKey)
    ? t(snapshot.levelNameKey)
    : snapshot.levelNameKey;
  const lowTime = snapshot.secondsLeft <= LOW_TIME_SECONDS;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-[1.2em] px-[1.6em] pt-[1em] text-[clamp(8px,min(1.35cqw,2.4cqh),22px)]"
      data-testid="hud"
    >
      <div className="flex items-center">
        <span className="relative z-10 grid size-[3.3em] shrink-0 place-items-center overflow-hidden rounded-full border-[0.22em] border-white bg-[radial-gradient(circle_at_35%_28%,#d8ffb0,#86cc45_50%,#3f8a1f)] shadow-[0_0_0_0.07em_#123726,0_0.25em_0.5em_rgb(0_0_0/40%)]">
          <span className="relative font-cute text-[1.6em] leading-none font-bold text-white [text-shadow:0_0.09em_0_#2d6a1d]">
            {snapshot.world}
          </span>
          <Gloss />
        </span>
        <span className="relative -ml-[1.4em] grid rounded-r-full border-[0.14em] border-l-0 border-white bg-gradient-to-b from-[#2c6b4f] via-[#1b4a35] to-[#123726] py-[0.2em] pr-[1.1em] pl-[1.8em] leading-tight shadow-[0_0.16em_0_#0a2116,0_0.3em_0.6em_rgb(0_0_0/35%)]">
          <span className="font-cute text-[0.75em] font-semibold tracking-wide text-[#c8ff8f]">
            {t('hud.world', { world: snapshot.world })}
          </span>
          <span className="font-cute text-[1.1em] font-bold text-white [text-shadow:0_0.09em_0_#0b2418]">
            {levelName}
          </span>
        </span>
      </div>
      <div className="flex items-center gap-[1.4em]">
        <Stat
          label={t('hud.lives')}
          value={String(snapshot.lives)}
          testId="hud-lives"
          tone="rose"
          iconMotion="motion-safe:animate-heartbeat"
          icon={<img src={`${ICON_PATH}/heart.svg`} alt="" className="size-full" />}
        />
        <Stat
          label={t('hud.gems')}
          value={String(snapshot.gems)}
          testId="hud-gems"
          tone="teal"
          shine
          icon={<img src={`${ICON_PATH}/gem.svg`} alt="" className="size-full" />}
        />
        <Stat
          label={t('hud.score')}
          value={String(snapshot.score)}
          testId="hud-score"
          tone="gold"
          icon={<img src={`${ICON_PATH}/relic.svg`} alt="" className="size-full" />}
        />
        <Stat
          label={t('hud.time')}
          value={formatTime(snapshot.secondsLeft)}
          testId="hud-time"
          tone={lowTime ? 'ember' : 'moss'}
          warn={lowTime}
          iconMotion={lowTime ? 'motion-safe:animate-heartbeat' : ''}
          icon={<Hourglass />}
        />
      </div>
    </div>
  );
};
