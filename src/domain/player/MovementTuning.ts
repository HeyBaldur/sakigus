export interface MovementTuning {
  readonly walkSpeed: number;
  readonly runSpeed: number;
  readonly groundAcceleration: number;
  readonly runAcceleration: number;
  readonly groundDeceleration: number;
  readonly skidDeceleration: number;
  readonly airAcceleration: number;
  readonly airDeceleration: number;
  readonly jumpVelocity: number;
  readonly runJumpBonus: number;
  readonly riseGravity: number;
  readonly jumpCutGravity: number;
  readonly fallGravity: number;
  readonly maxFallSpeed: number;
  readonly fastFallGravity: number;
  readonly fastFallMaxSpeed: number;
  readonly coyoteTime: number;
  readonly jumpBufferTime: number;
  readonly stompBounceVelocity: number;
  readonly stompBounceHeldVelocity: number;
}
