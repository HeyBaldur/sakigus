import { GAME_ACTIONS, type ActionSnapshot, type GameAction } from './GameAction.ts';

export class ActionTracker {
  private previous = new Set<GameAction>();

  snapshot(currentlyHeld: ReadonlySet<GameAction>): ActionSnapshot {
    const result = Object.fromEntries(
      GAME_ACTIONS.map((action) => {
        const held = currentlyHeld.has(action);
        const wasHeld = this.previous.has(action);
        return [action, { held, pressed: held && !wasHeld, released: !held && wasHeld }];
      }),
    ) as ActionSnapshot;
    this.previous = new Set(currentlyHeld);
    return result;
  }
}
