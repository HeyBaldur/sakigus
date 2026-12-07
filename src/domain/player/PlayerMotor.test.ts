import { describe, expect, it } from 'vitest';
import { INITIAL_MOTOR_STATE, stepMotor, type MotorIntent } from './PlayerMotor.ts';
import { MOVEMENT_TUNING } from './movementTuning.values.ts';

const airborne = { grounded: false, hitCeiling: false };

const fallFor = (fastFall: boolean, frames: number, startVelocity: number): number => {
  const intent: MotorIntent = {
    direction: 0,
    run: false,
    jumpPressed: false,
    jumpHeld: false,
    fastFall,
  };
  let state = { ...INITIAL_MOTOR_STATE, velocityY: startVelocity };
  for (let frame = 0; frame < frames; frame += 1)
    state = stepMotor(MOVEMENT_TUNING, state, intent, airborne, 1 / 60).state;
  return state.velocityY;
};

describe('fast fall', () => {
  it('falls faster while down is held', () => {
    expect(fallFor(true, 6, 0)).toBeGreaterThan(fallFor(false, 6, 0));
  });

  it('cuts a rise short while down is held', () => {
    expect(fallFor(true, 6, -800)).toBeGreaterThan(fallFor(false, 6, -800));
  });

  it('caps at the fast fall speed', () => {
    expect(fallFor(true, 120, 0)).toBe(MOVEMENT_TUNING.fastFallMaxSpeed);
    expect(fallFor(false, 120, 0)).toBe(MOVEMENT_TUNING.maxFallSpeed);
  });

  it('keeps its speed when down is released mid-fall', () => {
    expect(fallFor(false, 1, MOVEMENT_TUNING.fastFallMaxSpeed)).toBe(
      MOVEMENT_TUNING.fastFallMaxSpeed,
    );
  });

  it('does nothing on the ground', () => {
    const intent: MotorIntent = {
      direction: 0,
      run: false,
      jumpPressed: false,
      jumpHeld: false,
      fastFall: true,
    };
    const step = stepMotor(
      MOVEMENT_TUNING,
      INITIAL_MOTOR_STATE,
      intent,
      { grounded: true, hitCeiling: false },
      1 / 60,
    );
    expect(step.state.grounded).toBe(true);
  });
});
