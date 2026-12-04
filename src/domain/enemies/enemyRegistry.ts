import { ChargeBehavior } from './ChargeBehavior.ts';
import type { EnemyBehaviorFactory } from './EnemyBehavior.ts';
import { PatrolBehavior } from './PatrolBehavior.ts';

export class EnemyBehaviorRegistry {
  private readonly factories = new Map<string, EnemyBehaviorFactory>();

  register(behaviorType: string, factory: EnemyBehaviorFactory): this {
    this.factories.set(behaviorType, factory);
    return this;
  }

  has(behaviorType: string): boolean {
    return this.factories.has(behaviorType);
  }

  create(
    behaviorType: string,
    parameters: Parameters<EnemyBehaviorFactory>[0],
  ): ReturnType<EnemyBehaviorFactory> {
    const factory = this.factories.get(behaviorType);
    if (factory === undefined) throw new Error(`Unknown enemy behavior: ${behaviorType}`);
    return factory(parameters);
  }
}

export const createDefaultEnemyBehaviors = (): EnemyBehaviorRegistry =>
  new EnemyBehaviorRegistry()
    .register('patrol', (parameters) => new PatrolBehavior(parameters))
    .register('charge', (parameters) => new ChargeBehavior(parameters));
