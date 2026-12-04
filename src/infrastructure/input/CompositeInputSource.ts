import type { InputSource } from '../../application/ports/InputSource.ts';
import { combineSnapshots } from '../../domain/input/combineSnapshots.ts';
import type { ActionSnapshot } from '../../domain/input/GameAction.ts';

export class CompositeInputSource implements InputSource {
  private readonly sources: readonly InputSource[];

  constructor(sources: readonly InputSource[]) {
    this.sources = sources;
  }

  poll(): ActionSnapshot {
    return combineSnapshots(this.sources.map((source) => source.poll()));
  }

  dispose(): void {
    for (const source of this.sources) source.dispose();
  }
}
