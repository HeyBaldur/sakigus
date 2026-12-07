import { GAME_ACTIONS, type ActionSnapshot } from '../../../../domain/input/GameAction.ts';

export const mergePendingEdges = (
  pending: ActionSnapshot,
  latest: ActionSnapshot,
): ActionSnapshot =>
  Object.fromEntries(
    GAME_ACTIONS.map((action) => [
      action,
      {
        held: latest[action].held,
        pressed: pending[action].pressed || latest[action].pressed,
        released: pending[action].released || latest[action].released,
      },
    ]),
  ) as ActionSnapshot;

export const withoutEdges = (actions: ActionSnapshot): ActionSnapshot =>
  Object.fromEntries(
    Object.entries(actions).map(([action, state]) => [
      action,
      { held: state.held, pressed: false, released: false },
    ]),
  ) as ActionSnapshot;
