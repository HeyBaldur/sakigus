export interface EnemySenses {
  readonly blockedAhead: boolean;
  readonly groundAhead: boolean;
  readonly grounded: boolean;
  readonly playerDistanceX: number;
  readonly playerDistanceY: number;
}

export interface EnemyCommand {
  readonly velocityX: number;
  readonly facing: -1 | 1;
  readonly animation: string;
}

export interface EnemyBehavior {
  update(senses: EnemySenses, deltaSeconds: number): EnemyCommand;
}

export type EnemyParameters = Readonly<Record<string, number | string | boolean>>;

export type EnemyBehaviorFactory = (parameters: EnemyParameters) => EnemyBehavior;

export const numberParameter = (
  parameters: EnemyParameters,
  name: string,
  fallback: number,
): number => {
  const value = parameters[name];
  return typeof value === 'number' ? value : fallback;
};

export const facingParameter = (parameters: EnemyParameters): -1 | 1 =>
  parameters['facing'] === 'right' ? 1 : -1;
