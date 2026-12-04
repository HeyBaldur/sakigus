import { useEffect, useRef, type ReactNode } from 'react';
import type { GameDependencies, GameFactory } from '../../phaser/GameHandle.ts';

interface PhaserGameHostProps {
  readonly gameFactory: GameFactory;
  readonly dependencies: GameDependencies;
}

export const PhaserGameHost = ({ gameFactory, dependencies }: PhaserGameHostProps): ReactNode => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;
    const handle = gameFactory(container, dependencies);
    return () => {
      handle.destroy();
    };
  }, [gameFactory, dependencies]);

  return <div ref={containerRef} className="game-host" data-testid="game-host" />;
};
