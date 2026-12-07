import Phaser from 'phaser';
import { forestKey } from '../forest/forestArt.ts';
import type { EnemyActor } from './EnemyActor.ts';
import type { LevelEffects } from './LevelEffects.ts';
import { DEPTH } from './levelDecor.ts';
import type { WorldPoint } from './levelGrid.ts';

export const MAX_BOLTS = 2;
const SPEED = 620;
const GRAVITY = 2600;
const HOP_SPEED = 480;
const LIFETIME_SECONDS = 2.4;
const OFF_SCREEN_MARGIN = 40;

interface Bolt {
  readonly image: Phaser.Physics.Arcade.Image;
  readonly direction: -1 | 1;
  age: number;
}

export class SparkBolts {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly effects: LevelEffects;
  private bolts: Bolt[] = [];

  constructor(scene: Phaser.Scene, effects: LevelEffects) {
    this.group = scene.physics.add.group({ allowGravity: false });
    this.effects = effects;
  }

  get count(): number {
    return this.bolts.length;
  }

  get positions(): readonly WorldPoint[] {
    return this.bolts.map((bolt) => ({
      x: Math.round(bolt.image.x),
      y: Math.round(bolt.image.y),
    }));
  }

  fire(x: number, y: number, direction: -1 | 1): void {
    const image = this.group.create(x, y, forestKey('bolt')) as Phaser.Physics.Arcade.Image;
    image.setDepth(DEPTH.effects).setBlendMode(Phaser.BlendModes.ADD);
    const body = image.body as Phaser.Physics.Arcade.Body;
    body.setCircle(10, 6, 6);
    body.setAllowGravity(true);
    body.setGravityY(GRAVITY);
    body.setVelocity(direction * SPEED, 240);
    this.bolts.push({ image, direction, age: 0 });
    this.effects.sparkle(x, y, 0xfff2b0);
  }

  step(
    deltaSeconds: number,
    view: Phaser.Geom.Rectangle,
    enemies: readonly EnemyActor[],
    onHit: (enemy: EnemyActor) => void,
  ): void {
    for (const bolt of this.bolts) {
      bolt.age += deltaSeconds;
      const body = bolt.image.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down) body.setVelocityY(-HOP_SPEED);
      body.setVelocityX(bolt.direction * SPEED);
      bolt.image.angle += bolt.direction * 18;
      if (this.isSpent(bolt, body, view)) {
        this.burst(bolt);
        continue;
      }
      const area = new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
      const target = enemies.find(
        (enemy) =>
          enemy.isAlive && Phaser.Geom.Intersects.RectangleToRectangle(area, enemy.hurtArea()),
      );
      if (target !== undefined) {
        onHit(target);
        this.burst(bolt);
      }
      body.resetFlags();
    }
    this.bolts = this.bolts.filter((bolt) => bolt.image.active);
  }

  private isSpent(
    bolt: Bolt,
    body: Phaser.Physics.Arcade.Body,
    view: Phaser.Geom.Rectangle,
  ): boolean {
    const offScreen =
      bolt.image.x < view.left - OFF_SCREEN_MARGIN || bolt.image.x > view.right + OFF_SCREEN_MARGIN;
    return body.blocked.left || body.blocked.right || offScreen || bolt.age > LIFETIME_SECONDS;
  }

  private burst(bolt: Bolt): void {
    this.effects.sparkle(bolt.image.x, bolt.image.y, 0xb98bff);
    bolt.image.destroy();
  }
}
