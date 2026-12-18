import type { InputSource } from '../../application/ports/InputSource.ts';
import { ActionTracker } from '../../domain/input/ActionTracker.ts';
import {
  GAME_ACTIONS,
  type ActionSnapshot,
  type GameAction,
} from '../../domain/input/GameAction.ts';
import type { KeyBindings } from '../../domain/input/InputBindings.ts';

export class KeyboardInputSource implements InputSource {
  private readonly heldCodes = new Set<string>();
  private readonly pressedSinceLastPoll = new Set<string>();
  private readonly tracker = new ActionTracker();
  private readonly target: Window;
  private bindings: KeyBindings;

  constructor(target: Window, bindings: KeyBindings) {
    this.target = target;
    this.bindings = bindings;
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  setBindings(bindings: KeyBindings): void {
    this.bindings = bindings;
  }

  poll(): ActionSnapshot {
    const held = new Set<GameAction>(
      GAME_ACTIONS.filter((action) => this.bindings[action].some((code) => this.isDown(code))),
    );
    this.pressedSinceLastPoll.clear();
    return this.tracker.snapshot(held);
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.isBound(event.code)) return;
    event.preventDefault();
    this.heldCodes.add(event.code);
    this.pressedSinceLastPoll.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.heldCodes.delete(event.code);
  };

  private readonly onBlur = (): void => {
    this.heldCodes.clear();
  };

  private isDown(code: string): boolean {
    return this.heldCodes.has(code) || this.pressedSinceLastPoll.has(code);
  }

  private isBound(code: string): boolean {
    return GAME_ACTIONS.some((action) => this.bindings[action].includes(code));
  }
}
