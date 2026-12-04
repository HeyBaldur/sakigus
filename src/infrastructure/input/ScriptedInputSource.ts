import type { InputSource } from '../../application/ports/InputSource.ts';
import { ActionTracker } from '../../domain/input/ActionTracker.ts';
import type { ActionSnapshot, GameAction } from '../../domain/input/GameAction.ts';

export class ScriptedInputSource implements InputSource {
  private readonly tracker = new ActionTracker();
  private readonly script: () => readonly GameAction[];

  constructor(script: () => readonly GameAction[]) {
    this.script = script;
  }

  poll(): ActionSnapshot {
    return this.tracker.snapshot(new Set(this.script()));
  }

  dispose(): void {
    this.tracker.snapshot(new Set());
  }
}
