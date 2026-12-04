import type { InputSource } from '../../application/ports/InputSource.ts';
import { ActionTracker } from '../../domain/input/ActionTracker.ts';
import {
  GAME_ACTIONS,
  type ActionSnapshot,
  type GameAction,
} from '../../domain/input/GameAction.ts';
import type { GamepadButtonBindings } from '../../domain/input/InputBindings.ts';

const STICK_DEADZONE = 0.35;

const stickActions = (pad: Gamepad): GameAction[] => {
  const horizontal = pad.axes[0] ?? 0;
  const vertical = pad.axes[1] ?? 0;
  const actions: GameAction[] = [];
  if (horizontal < -STICK_DEADZONE) actions.push('moveLeft');
  if (horizontal > STICK_DEADZONE) actions.push('moveRight');
  if (vertical < -STICK_DEADZONE) actions.push('up');
  if (vertical > STICK_DEADZONE) actions.push('down');
  return actions;
};

export class GamepadInputSource implements InputSource {
  private readonly tracker = new ActionTracker();
  private readonly readPads: () => readonly (Gamepad | null)[];
  private readonly bindings: GamepadButtonBindings;

  constructor(readPads: () => readonly (Gamepad | null)[], bindings: GamepadButtonBindings) {
    this.readPads = readPads;
    this.bindings = bindings;
  }

  poll(): ActionSnapshot {
    const held = new Set<GameAction>();
    for (const pad of this.readPads()) {
      if (pad === null) continue;
      for (const action of GAME_ACTIONS) {
        if (this.bindings[action].some((index) => pad.buttons[index]?.pressed === true))
          held.add(action);
      }
      for (const action of stickActions(pad)) held.add(action);
    }
    return this.tracker.snapshot(held);
  }

  dispose(): void {
    return;
  }
}
