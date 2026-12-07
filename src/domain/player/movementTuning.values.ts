import type { MovementTuning } from './MovementTuning.ts';

export const MOVEMENT_TUNING: MovementTuning = {
  walkSpeed: 290,
  runSpeed: 470,
  groundAcceleration: 1700,
  runAcceleration: 2100,
  groundDeceleration: 2300,
  skidDeceleration: 3800,
  airAcceleration: 1450,
  airDeceleration: 500,
  jumpVelocity: 929,
  runJumpBonus: 70,
  riseGravity: 2600,
  jumpCutGravity: 6200,
  fallGravity: 4200,
  maxFallSpeed: 1250,
  fastFallGravity: 7600,
  fastFallMaxSpeed: 1600,
  coyoteTime: 0.1,
  jumpBufferTime: 0.13,
  stompBounceVelocity: 700,
  stompBounceHeldVelocity: 960,
};
