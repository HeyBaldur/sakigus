import {
  facingParameter,
  numberParameter,
  type EnemyBehavior,
  type EnemyCommand,
  type EnemyParameters,
  type EnemySenses,
} from './EnemyBehavior.ts';

type ChargePhase = 'watching' | 'windingUp' | 'charging' | 'recovering';

export class ChargeBehavior implements EnemyBehavior {
  private phase: ChargePhase = 'watching';
  private phaseTime = 0;
  private facing: -1 | 1;
  private readonly sightRange: number;
  private readonly sightHeight: number;
  private readonly windUpSeconds: number;
  private readonly chargeSpeed: number;
  private readonly recoverSeconds: number;
  private readonly wanderSpeed: number;

  constructor(parameters: EnemyParameters) {
    this.facing = facingParameter(parameters);
    this.sightRange = numberParameter(parameters, 'sightRange', 420);
    this.sightHeight = numberParameter(parameters, 'sightHeight', 80);
    this.windUpSeconds = numberParameter(parameters, 'windUpSeconds', 0.55);
    this.chargeSpeed = numberParameter(parameters, 'chargeSpeed', 430);
    this.recoverSeconds = numberParameter(parameters, 'recoverSeconds', 0.9);
    this.wanderSpeed = numberParameter(parameters, 'wanderSpeed', 40);
  }

  update(senses: EnemySenses, deltaSeconds: number): EnemyCommand {
    this.phaseTime += deltaSeconds;
    const handlers: Record<ChargePhase, (input: EnemySenses) => EnemyCommand> = {
      watching: (input) => this.watch(input),
      windingUp: () => this.windUp(),
      charging: (input) => this.charge(input),
      recovering: () => this.recover(),
    };
    return handlers[this.phase](senses);
  }

  private enter(phase: ChargePhase): void {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private seesPlayer(senses: EnemySenses): boolean {
    return (
      Math.abs(senses.playerDistanceX) <= this.sightRange &&
      Math.abs(senses.playerDistanceY) <= this.sightHeight
    );
  }

  private watch(senses: EnemySenses): EnemyCommand {
    if (this.seesPlayer(senses)) {
      this.facing = senses.playerDistanceX >= 0 ? 1 : -1;
      this.enter('windingUp');
      return this.windUp();
    }
    if (senses.blockedAhead || (senses.grounded && !senses.groundAhead)) {
      this.facing = this.facing === 1 ? -1 : 1;
    }
    return { velocityX: this.facing * this.wanderSpeed, facing: this.facing, animation: 'move' };
  }

  private windUp(): EnemyCommand {
    if (this.phaseTime >= this.windUpSeconds) this.enter('charging');
    return { velocityX: 0, facing: this.facing, animation: 'windUp' };
  }

  private charge(senses: EnemySenses): EnemyCommand {
    if (senses.blockedAhead || (senses.grounded && !senses.groundAhead)) {
      this.enter('recovering');
      return this.recover();
    }
    return { velocityX: this.facing * this.chargeSpeed, facing: this.facing, animation: 'charge' };
  }

  private recover(): EnemyCommand {
    if (this.phaseTime >= this.recoverSeconds) {
      this.facing = this.facing === 1 ? -1 : 1;
      this.enter('watching');
    }
    return { velocityX: 0, facing: this.facing, animation: 'recover' };
  }
}
