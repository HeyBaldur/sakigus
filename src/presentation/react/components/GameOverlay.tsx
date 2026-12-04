import { useEffect, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext.tsx';

export type OverlayState =
  | { readonly kind: 'none' }
  | { readonly kind: 'paused' }
  | { readonly kind: 'lifeLost'; readonly lives: number }
  | { readonly kind: 'levelComplete'; readonly score: number }
  | { readonly kind: 'gameOver'; readonly score: number };

interface GameOverlayProps {
  readonly state: OverlayState;
  readonly onResume: () => void;
}

const RESUME_KEYS = new Set(['Escape', 'KeyP']);

export const GameOverlay = ({ state, onResume }: GameOverlayProps): ReactNode => {
  const { t } = useI18n();

  useEffect(() => {
    if (state.kind !== 'paused') return;
    const onKey = (event: KeyboardEvent): void => {
      if (RESUME_KEYS.has(event.code)) onResume();
    };
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keyup', onKey);
    };
  }, [state.kind, onResume]);

  switch (state.kind) {
    case 'none':
      return null;
    case 'paused':
      return (
        <div
          className="overlay overlay-dim"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          data-testid="pause-overlay"
        >
          <h2 id="pause-title">{t('overlay.paused')}</h2>
          <button type="button" className="overlay-button" onClick={onResume} autoFocus>
            {t('overlay.resume')}
          </button>
          <p className="overlay-hint">{t('overlay.resumeHint')}</p>
        </div>
      );
    case 'lifeLost':
      return (
        <div className="overlay" role="status" data-testid="life-lost">
          <p className="overlay-banner">{t('overlay.lifeLost', { lives: state.lives })}</p>
        </div>
      );
    case 'levelComplete':
      return (
        <div className="overlay" role="status" data-testid="level-complete">
          <h2 className="overlay-headline">{t('overlay.levelComplete')}</h2>
          <p className="overlay-banner">
            {t('overlay.levelCompleteScore', { score: state.score })}
          </p>
        </div>
      );
    case 'gameOver':
      return (
        <div className="overlay overlay-dim" role="status" data-testid="game-over">
          <h2 className="overlay-headline">{t('overlay.gameOver')}</h2>
          <p className="overlay-banner">{t('overlay.gameOverScore', { score: state.score })}</p>
        </div>
      );
  }
};
