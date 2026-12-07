import {
  facingParameter,
  numberParameter,
  type EnemyBehavior,
  type EnemyCommand,
  type EnemyParameters,
  type EnemySenses,
} from './EnemyBehavior.ts';

export class PatrolBehavior implements EnemyBehavior {
  private facing: -1 | 1;
  private readonly speed: number;
  private readonly turnsAtLedges: boolean;

  constructor(parameters: EnemyParameters) {
    this.facing = facingParameter(parameters);
    this.speed = numberParameter(parameters, 'speed', 135);
    this.turnsAtLedges = parameters['turnsAtLedges'] !== false;
  }

  update(senses: EnemySenses): EnemyCommand {
    const ledgeAhead = this.turnsAtLedges && senses.grounded && !senses.groundAhead;
    if (senses.blockedAhead || ledgeAhead) this.facing = this.facing === 1 ? -1 : 1;
    return { velocityX: this.facing * this.speed, facing: this.facing, animation: 'move' };
  }
}
