import type { MovementTuning } from '../player/MovementTuning.ts';
import { TILE_SIZE } from './LevelDefinition.ts';

export interface JumpEnvelope {
  readonly maxRiseTiles: number;
  readonly reachForRise: (riseTiles: number) => number;
}

const SAFETY_MARGIN_TILES = 0.35;

export const createJumpEnvelope = (tuning: MovementTuning): JumpEnvelope => {
  const launchSpeed = tuning.jumpVelocity + tuning.runJumpBonus;
  const apexHeight = (launchSpeed * launchSpeed) / (2 * tuning.riseGravity);
  const timeToApex = launchSpeed / tuning.riseGravity;
  const maxRiseTiles = apexHeight / TILE_SIZE - SAFETY_MARGIN_TILES;
  return {
    maxRiseTiles,
    reachForRise: (riseTiles) => {
      if (riseTiles > maxRiseTiles) return -1;
      const dropFromApex = apexHeight - riseTiles * TILE_SIZE;
      const fallTime = Math.sqrt((2 * dropFromApex) / tuning.fallGravity);
      const fallCapped = Math.min(fallTime, timeToApex * 3);
      const distance = tuning.runSpeed * (timeToApex + fallCapped);
      return distance / TILE_SIZE - SAFETY_MARGIN_TILES - 1;
    },
  };
};
