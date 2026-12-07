import { useEffect, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext.tsx';

export type OverlayState =
  | { readonly kind: 'none' }
  | { readonly kind: 'paused' }
  | { readonly kind: 'lifeLost'; readonly lives: number }
  | { readonly kind: 'levelComplete'; readonly score: number; readonly canContinue: boolean }
  | { readonly kind: 'gameOver'; readonly score: number };

interface GameOverlayProps {
  readonly state: OverlayState;
  readonly onResume: () => void;
}

const RESUME_KEYS = new Set(['Space', 'Escape', 'KeyP']);

export const GameOverlay = ({ state, onResume }: GameOverlayProps): ReactNode => {
  const { t } = useI18n();

  useEffect(() => {
    if (state.kind !== 'paused') return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.repeat || !RESUME_KEYS.has(event.code)) return;
      event.preventDefault();
      onResume();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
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
          <p className="overlay-banner">
            <span className="overlay-plaque">
              <span className="overlay-plaque-text">
                {t('overlay.lifeLost', { lives: state.lives })}
              </span>
            </span>
          </p>
        </div>
      );
    case 'levelComplete':
      return (
        <div className="overlay" role="status" data-testid="level-complete">
          <h2 className="overlay-celebration" aria-label={t('overlay.celebration')}>
            {Array.from(t('overlay.celebration')).map((letter, index) => (
              <span
                key={`${letter}-${String(index)}`}
                aria-hidden="true"
                style={{ animationDelay: `${String(index * 70)}ms, ${String(600 + index * 70)}ms` }}
              >
                {letter}
              </span>
            ))}
          </h2>
          <p className="overlay-banner">
            <span className="overlay-plaque">
              <span className="overlay-plaque-text">
                {t('overlay.levelCompleteScore', { score: state.score })}
              </span>
            </span>
          </p>
          {state.canContinue && (
            <p className="overlay-hint" data-testid="continue-hint">
              {t('overlay.continueHint')}
            </p>
          )}
        </div>
      );
    case 'gameOver':
      return (
        <div className="overlay overlay-dim" role="status" data-testid="game-over">
          <h2 className="overlay-headline">{t('overlay.gameOver')}</h2>
          <p className="overlay-banner">
            <span className="overlay-plaque">
              <span className="overlay-plaque-text">
                {t('overlay.gameOverScore', { score: state.score })}
              </span>
            </span>
          </p>
        </div>
      );
  }
};
