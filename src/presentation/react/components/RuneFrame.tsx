import type { CSSProperties, ReactNode } from 'react';

const cutStyle = (cut: number): CSSProperties => ({ ['--cut' as string]: `${String(cut)}px` });

export { cutStyle };

export const RuneGem = ({ className = '' }: { readonly className?: string }): ReactNode => (
  <span
    aria-hidden="true"
    className={`block size-2.5 rotate-45 border border-relic/80 bg-gradient-to-br from-moss-300 to-haze-500 shadow-[0_0_10px_rgb(180_240_112/70%)] motion-safe:animate-shimmer ${className}`}
  />
);

interface RuneFrameProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly innerClassName?: string;
  readonly cut?: number;
  readonly delay?: number;
  readonly still?: boolean;
}

export const RuneFrame = ({
  children,
  className = '',
  innerClassName = '',
  cut = 14,
  delay = 0,
  still = false,
}: RuneFrameProps): ReactNode => (
  <div
    className={`group/frame relative ${still ? '' : 'motion-safe:animate-reveal'} ${className}`}
    style={{ animationDelay: `${String(delay)}ms` }}
  >
    <span
      aria-hidden="true"
      className="chamfer rune-border absolute inset-0"
      style={cutStyle(cut)}
    />
    {!still && (
      <span
        aria-hidden="true"
        className="chamfer absolute inset-0 bg-[linear-gradient(135deg,#fff0b8,#b4f070_45%,#fff0b8)] opacity-0 transition-opacity duration-500 group-hover/frame:opacity-70"
        style={cutStyle(cut)}
      />
    )}
    <span
      aria-hidden="true"
      className="chamfer rune-fill absolute inset-[1.5px]"
      style={cutStyle(cut - 0.6)}
    />
    <div className={`relative h-full ${innerClassName}`}>{children}</div>
  </div>
);

export const RuneHeading = ({ children }: { readonly children: ReactNode }): ReactNode => (
  <h2 className="m-0 mb-3 flex items-center gap-2.5 font-display text-lg tracking-wide text-moss-400">
    <RuneGem className="size-2" />
    <span>{children}</span>
    <span
      aria-hidden="true"
      className="h-px flex-1 bg-gradient-to-r from-relic/60 via-moss-400/25 to-transparent"
    />
  </h2>
);
