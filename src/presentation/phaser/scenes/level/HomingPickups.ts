import type Phaser from 'phaser';
import { TILE_SIZE } from '../../../../domain/level/LevelDefinition.ts';
import { forestKey } from '../forest/forestArt.ts';
import type { LevelEffects } from './LevelEffects.ts';
import { DEPTH } from './levelDecor.ts';
import type { WorldPoint } from './levelGrid.ts';

const START_SPEED = 260;
const ACCELERATION = 2600;
const MAX_SPEED = 2400;
const CATCH_DISTANCE = 34;

interface HomingPickup {
  readonly image: Phaser.GameObjects.Image;
  readonly glow: Phaser.GameObjects.Image;
  readonly onCollect: (x: number, y: number) => void;
  speed: number;
  chasing: boolean;
}

export class HomingPickups {
  private readonly scene: Phaser.Scene;
  private readonly effects: LevelEffects;
  private pickups: HomingPickup[] = [];

  constructor(scene: Phaser.Scene, effects: LevelEffects) {
    this.scene = scene;
    this.effects = effects;
  }

  release(
    origin: WorldPoint,
    texture: string,
    color: number,
    onCollect: (x: number, y: number) => void,
  ): void {
    const glow = this.effects.glow(origin.x, origin.y, color, 1.8, 0.6);
    const image = this.scene.add
      .image(origin.x, origin.y, forestKey(texture))
      .setDepth(DEPTH.terrain - 1);
    const pickup: HomingPickup = { image, glow, onCollect, speed: START_SPEED, chasing: false };
    this.pickups.push(pickup);
    this.scene.tweens.add({
      targets: [image, glow],
      y: origin.y - TILE_SIZE,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        image.setDepth(DEPTH.effects);
        pickup.chasing = true;
      },
    });
    this.scene.tweens.add({ targets: image, angle: 360, duration: 1400, repeat: -1 });
  }

  chase(target: WorldPoint, deltaSeconds: number): void {
    for (const pickup of this.pickups) {
      if (pickup.chasing) this.moveToward(pickup, target, deltaSeconds);
    }
    this.pickups = this.pickups.filter((pickup) => pickup.image.active);
  }

  private moveToward(pickup: HomingPickup, target: WorldPoint, deltaSeconds: number): void {
    const dx = target.x - pickup.image.x;
    const dy = target.y - pickup.image.y;
    const distance = Math.hypot(dx, dy);
    if (distance < CATCH_DISTANCE) {
      pickup.chasing = false;
      pickup.image.destroy();
      pickup.glow.destroy();
      pickup.onCollect(target.x, target.y);
      return;
    }
    pickup.speed = Math.min(MAX_SPEED, pickup.speed + ACCELERATION * deltaSeconds);
    const travel = Math.min(distance, pickup.speed * deltaSeconds);
    const x = pickup.image.x + (dx / distance) * travel;
    const y = pickup.image.y + (dy / distance) * travel + Math.sin(pickup.image.angle / 30) * 1.5;
    pickup.image.setPosition(x, y);
    pickup.glow.setPosition(x, y);
  }
}
