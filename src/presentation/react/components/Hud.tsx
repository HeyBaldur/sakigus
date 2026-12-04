import type { ReactNode } from 'react';
import { DICTIONARIES, type TranslationKey } from '../../../infrastructure/i18n/dictionaries.ts';
import type { HudSnapshot } from '../../bridge/GameBridge.ts';
import { useI18n } from '../i18n/I18nContext.tsx';

const ICON_PATH = 'assets/generated/forest';

const isTranslationKey = (candidate: string): candidate is TranslationKey =>
  candidate in DICTIONARIES.en;

const formatTime = (seconds: number): string => String(Math.max(0, seconds)).padStart(3, '0');

interface HudProps {
  readonly snapshot: HudSnapshot;
}

export const Hud = ({ snapshot }: HudProps): ReactNode => {
  const { t } = useI18n();
  const levelName = isTranslationKey(snapshot.levelNameKey)
    ? t(snapshot.levelNameKey)
    : snapshot.levelNameKey;
  return (
    <div className="hud" data-testid="hud">
      <div className="hud-cell hud-level">
        <span className="hud-label">{t('hud.world', { world: snapshot.world })}</span>
        <span className="hud-value">{levelName}</span>
      </div>
      <div className="hud-cell">
        <img src={`${ICON_PATH}/heart.svg`} alt="" className="hud-icon" />
        <span className="hud-label">{t('hud.lives')}</span>
        <span className="hud-value" data-testid="hud-lives">
          {snapshot.lives}
        </span>
      </div>
      <div className="hud-cell">
        <img src={`${ICON_PATH}/gem.svg`} alt="" className="hud-icon" />
        <span className="hud-label">{t('hud.gems')}</span>
        <span className="hud-value" data-testid="hud-gems">
          {snapshot.gems}
        </span>
      </div>
      <div className="hud-cell">
        <span className="hud-label">{t('hud.score')}</span>
        <span className="hud-value" data-testid="hud-score">
          {String(snapshot.score).padStart(7, '0')}
        </span>
      </div>
      <div className={`hud-cell ${snapshot.secondsLeft <= 60 ? 'hud-warning' : ''}`}>
        <span className="hud-label">{t('hud.time')}</span>
        <span className="hud-value" data-testid="hud-time">
          {formatTime(snapshot.secondsLeft)}
        </span>
      </div>
    </div>
  );
};
