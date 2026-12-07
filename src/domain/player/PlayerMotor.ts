import type { MovementTuning } from './MovementTuning.ts';

export interface MotorIntent {
  readonly direction: -1 | 0 | 1;
  readonly run: boolean;
  readonly jumpPressed: boolean;
  readonly jumpHeld: boolean;
  readonly fastFall?: boolean;
}

export interface MotorContact {
  readonly grounded: boolean;
  readonly hitCeiling: boolean;
}

export interface MotorState {
  readonly velocityX: number;
  readonly velocityY: number;
  readonly facing: -1 | 1;
  readonly coyoteTimer: number;
  readonly jumpBufferTimer: number;
  readonly rising: boolean;
  readonly grounded: boolean;
}

export type MotorEvent = 'jumped' | 'landed' | 'skidding';

export interface MotorStep {
  readonly state: MotorState;
  readonly events: readonly MotorEvent[];
}

export const GROUND_STICK_VELOCITY = 60;

export const INITIAL_MOTOR_STATE: MotorState = {
  velocityX: 0,
  velocityY: 0,
  facing: 1,
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  rising: false,
  grounded: false,
};

const approach = (current: number, target: number, maxDelta: number): number =>
  current < target ? Math.min(current + maxDelta, target) : Math.max(current - maxDelta, target);

const horizontalRate = (
  tuning: MovementTuning,
  intent: MotorIntent,
  velocityX: number,
  grounded: boolean,
): number => {
  const reversing = intent.direction !== 0 && Math.sign(velocityX) === -intent.direction;
  if (!grounded) return intent.direction === 0 ? tuning.airDeceleration : tuning.airAcceleration;
  if (intent.direction === 0) return tuning.groundDeceleration;
  if (reversing) return tuning.skidDeceleration;
  return intent.run ? tuning.runAcceleration : tuning.groundAcceleration;
};

const nextVelocityX = (
  tuning: MovementTuning,
  intent: MotorIntent,
  state: MotorState,
  deltaSeconds: number,
): number => {
  const topSpeed = intent.run ? tuning.runSpeed : tuning.walkSpeed;
  const target = intent.direction * topSpeed;
  const rate = horizontalRate(tuning, intent, state.velocityX, state.grounded);
  return approach(state.velocityX, target, rate * deltaSeconds);
};

const gravityFor = (
  tuning: MovementTuning,
  velocityY: number,
  rising: boolean,
  jumpHeld: boolean,
): number => {
  if (velocityY >= 0) return tuning.fallGravity;
  return rising && jumpHeld ? tuning.riseGravity : tuning.jumpCutGravity;
};

export const stepMotor = (
  tuning: MovementTuning,
  state: MotorState,
  intent: MotorIntent,
  contact: MotorContact,
  deltaSeconds: number,
): MotorStep => {
  const events: MotorEvent[] = [];
  const landed = contact.grounded && !state.grounded;
  if (landed) events.push('landed');
  const coyoteTimer = contact.grounded
    ? tuning.coyoteTime
    : Math.max(0, state.coyoteTimer - deltaSeconds);
  const jumpBufferTimer = intent.jumpPressed
    ? tuning.jumpBufferTime
    : Math.max(0, state.jumpBufferTimer - deltaSeconds);
  const groundedState: MotorState = { ...state, grounded: contact.grounded };
  const velocityX = nextVelocityX(tuning, intent, groundedState, deltaSeconds);
  if (
    contact.grounded &&
    intent.direction !== 0 &&
    Math.sign(state.velocityX) === -intent.direction &&
    Math.abs(state.velocityX) > tuning.walkSpeed * 0.5
  ) {
    events.push('skidding');
  }
  const facing = intent.direction === 0 ? state.facing : intent.direction;
  const canJump = coyoteTimer > 0 && jumpBufferTimer > 0;
  if (canJump) {
    const runBonus = (Math.abs(velocityX) / tuning.runSpeed) * tuning.runJumpBonus;
    events.push('jumped');
    return {
      events,
      state: {
        velocityX,
        velocityY: -(tuning.jumpVelocity + runBonus),
        facing,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        rising: true,
        grounded: false,
      },
    };
  }
  const startingVelocityY = contact.grounded
    ? 0
    : contact.hitCeiling
      ? Math.max(0, state.velocityY)
      : state.velocityY;
  const fastFall = intent.fastFall === true && !contact.grounded;
  const rising = !fastFall && state.rising && startingVelocityY < 0 && intent.jumpHeld;
  const gravity = fastFall
    ? tuning.fastFallGravity
    : gravityFor(tuning, startingVelocityY, rising, intent.jumpHeld);
  const fallCap = fastFall ? tuning.fastFallMaxSpeed : tuning.maxFallSpeed;
  const velocityY = contact.grounded
    ? GROUND_STICK_VELOCITY
    : Math.min(Math.max(fallCap, startingVelocityY), startingVelocityY + gravity * deltaSeconds);
  return {
    events,
    state: {
      velocityX,
      velocityY,
      facing,
      coyoteTimer,
      jumpBufferTimer,
      rising,
      grounded: contact.grounded,
    },
  };
};

export const bounceFromStomp = (
  tuning: MovementTuning,
  state: MotorState,
  jumpHeld: boolean,
): MotorState => ({
  ...state,
  velocityY: -(jumpHeld ? tuning.stompBounceHeldVelocity : tuning.stompBounceVelocity),
  rising: jumpHeld,
  coyoteTimer: 0,
  grounded: false,
});
