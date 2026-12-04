import { GAME_ACTIONS, type ActionSnapshot } from './GameAction.ts';

export const combineSnapshots = (snapshots: readonly ActionSnapshot[]): ActionSnapshot =>
  Object.fromEntries(
    GAME_ACTIONS.map((action) => [
      action,
      {
        held: snapshots.some((snapshot) => snapshot[action].held),
        pressed: snapshots.some((snapshot) => snapshot[action].pressed),
        released: snapshots.some((snapshot) => snapshot[action].released),
      },
    ]),
  ) as ActionSnapshot;
