import type { ActionSnapshot } from '../../domain/input/GameAction.ts';

export interface InputSource {
  poll(): ActionSnapshot;
  dispose(): void;
}
