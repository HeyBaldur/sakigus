import { ACTOR_FEET } from './levelDecor.ts';
import Phaser from 'phaser';
import type { EnemyBehavior, EnemyCommand } from '../../../../domain/enemies/EnemyBehavior.ts';
import {
  VENDOR_MANIFEST_KEY,
  enemySheetKey,
  forestKey,
  type CreatureSheets,
  type EnemySpriteKey,
  type VendorManifest,
} from '../forest/forestArt.ts';

export interface EnemyArchetype {
  readonly sprite: EnemySpriteKey;
  readonly behavior: string;
  readonly scale: number;
  readonly bodyWidth: number;
  readonly bodyHeight: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly stompPointsMultiplier: number;
  readonly video?: boolean;
  readonly glowTint?: number;
  readonly clips?: Readonly<Record<string, string>>;
}

export const ENEMY_ARCHETYPES: Readonly<Record<string, EnemyArchetype>> = {
  mossSlime: {
    sprite: 'mossSlime',
    behavior: 'patrol',
    scale: 0.85,
    bodyWidth: 64,
    bodyHeight: 44,
    frameWidth: 84,
    frameHeight: 56,
    stompPointsMultiplier: 1,
  },
  emberSlime: {
    sprite: 'emberSlime',
    behavior: 'charge',
    scale: 0.78,
    bodyWidth: 72,
    bodyHeight: 52,
    frameWidth: 117,
    frameHeight: 74,
    stompPointsMultiplier: 2,
  },
  mossgrub: {
    sprite: 'mossgrub',
    behavior: 'patrol',
    scale: 1,
    bodyWidth: 60,
    bodyHeight: 56,
    frameWidth: 137,
    frameHeight: 104,
    stompPointsMultiplier: 1,
    video: true,
    glowTint: 0xb8f07a,
  },
  thornback: {
    sprite: 'thornback',
    behavior: 'charge',
    scale: 1,
    bodyWidth: 72,
    bodyHeight: 56,
    frameWidth: 116,
    frameHeight: 90,
    stompPointsMultiplier: 2,
    video: true,
    glowTint: 0x7ff0e0,
    clips: { move: 'move', windUp: 'curl', charge: 'roll', recover: 'uncurl' },
  },
};

const ENEMY_GRAVITY = 2600;
const ANIMATION_SPEED: Readonly<Record<string, number>> = {
  move: 1,
  windUp: 2.6,
  charge: 2.2,
  recover: 0.4,
};

export interface GroundProbe {
  isSolidAt(worldX: number, worldY: number): boolean;
}

export class EnemyActor {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  readonly archetype: EnemyArchetype;
  private readonly behavior: EnemyBehavior;
  private alive = true;
  private command: EnemyCommand;
  private wobble = Math.random() * Math.PI * 2;
  private readonly sheets: CreatureSheets | undefined;
  private clip = 'move';
  private readonly glow: Phaser.GameObjects.Image | undefined;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    archetype: EnemyArchetype,
    behavior: EnemyBehavior,
  ) {
    this.archetype = archetype;
    this.behavior = behavior;
    const manifest = scene.cache.json.get(VENDOR_MANIFEST_KEY) as VendorManifest;
    this.sheets =
      archetype.video === true
        ? (manifest[archetype.sprite as keyof VendorManifest] as CreatureSheets | undefined)
        : undefined;
    const anchorX = this.sheets?.anchorX ?? 0.5;
    const anchorY = this.sheets?.anchorY ?? 1;
    this.sprite = scene.physics.add
      .sprite(x, y, enemySheetKey(archetype.sprite), 0)
      .setOrigin(anchorX, anchorY)
      .setScale(archetype.scale);
    const body = this.body;
    body.setSize(archetype.bodyWidth, archetype.bodyHeight, false);
    body.setOffset(
      archetype.frameWidth * anchorX - archetype.bodyWidth / 2,
      archetype.frameHeight * anchorY - archetype.bodyHeight - ACTOR_FEET / archetype.scale,
    );
    body.setGravityY(ENEMY_GRAVITY);
    body.setMaxVelocity(1000, 1100);
    this.sprite.play({
      key: enemySheetKey(archetype.sprite),
      startFrame: Phaser.Math.Between(0, 20),
    });
    this.command = { velocityX: 0, facing: -1, animation: 'move' };
    const glowTint = archetype.glowTint;
    if (glowTint !== undefined) {
      const glow = scene.add
        .image(x, y, forestKey('glow'))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(glowTint)
        .setAlpha(0.32)
        .setScale(2.4);
      this.glow = glow;
      this.sprite.once(Phaser.GameObjects.Events.DESTROY, () => {
        glow.destroy();
      });
    }
  }

  setDepth(depth: number): void {
    this.sprite.setDepth(depth);
    this.glow?.setDepth(depth - 0.1);
  }

  syncGlow(): void {
    if (this.glow === undefined) return;
    this.glow
      .setPosition(this.sprite.x, this.sprite.y - this.sprite.displayHeight * 0.4)
      .setAlpha(this.alive ? 0.32 * this.sprite.alpha : 0);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get isAlive(): boolean {
    return this.alive;
  }

  update(
    ground: GroundProbe,
    heroX: number,
    heroY: number,
    deltaSeconds: number,
    camera: Phaser.Cameras.Scene2D.Camera,
  ): void {
    if (!this.alive) return;
    const awake =
      this.sprite.x > camera.scrollX - 200 && this.sprite.x < camera.scrollX + camera.width + 200;
    if (!awake) {
      this.body.setVelocityX(0);
      return;
    }
    const body = this.body;
    const facing = this.command.facing;
    const frontX = facing > 0 ? body.right + 4 : body.left - 4;
    this.command = this.behavior.update(
      {
        blockedAhead: facing > 0 ? body.blocked.right : body.blocked.left,
        groundAhead: ground.isSolidAt(frontX, body.bottom + 8),
        grounded: body.blocked.down,
        playerDistanceX: heroX - this.sprite.x,
        playerDistanceY: heroY - this.sprite.y,
      },
      deltaSeconds,
    );
    body.setVelocityX(this.command.velocityX);
    this.sprite.setFlipX(this.command.facing > 0);
    if (this.sheets !== undefined) {
      this.playClip(this.archetype.clips?.[this.command.animation] ?? this.command.animation);
      return;
    }
    this.animateBody(deltaSeconds);
    this.sprite.anims.timeScale = ANIMATION_SPEED[this.command.animation] ?? 1;
    if (this.command.animation === 'windUp') this.sprite.setTint(0xffb08a);
    else this.sprite.clearTint();
  }

  private playClip(clip: string): void {
    if (clip === this.clip || this.sheets?.animations[clip] === undefined) return;
    this.clip = clip;
    this.sprite.play(enemySheetKey(this.archetype.sprite, clip));
  }

  private animateBody(deltaSeconds: number): void {
    const mode = this.command.animation;
    const rate = mode === 'charge' ? 16 : mode === 'windUp' ? 22 : mode === 'recover' ? 4 : 8;
    const depth = mode === 'charge' ? 0.16 : mode === 'windUp' ? 0.12 : 0.09;
    this.wobble += deltaSeconds * rate;
    const pulse = Math.sin(this.wobble);
    const base = this.archetype.scale;
    this.sprite.setScale(base * (1 + pulse * depth), base * (1 - pulse * depth));
    this.sprite.setAngle(
      mode === 'charge' ? this.command.facing * 8 : Math.sin(this.wobble * 0.5) * 3,
    );
  }

  hurtArea(): Phaser.Geom.Rectangle {
    const body = this.body;
    const inset = body.width * 0.15;
    return new Phaser.Geom.Rectangle(
      body.x + inset,
      body.y + body.height * 0.2,
      body.width - inset * 2,
      body.height * 0.8,
    );
  }

  squash(): void {
    this.alive = false;
    this.glow?.setVisible(false);
    this.body.enable = false;
    const scene = this.sprite.scene;
    if (this.sheets?.animations['defeat'] !== undefined) {
      this.sprite.setVelocity(0, 0);
      this.sprite.play(enemySheetKey(this.archetype.sprite, 'defeat'));
      scene.tweens.add({
        targets: this.sprite,
        alpha: 0,
        delay: 560,
        duration: 260,
        onComplete: () => {
          this.sprite.destroy();
        },
      });
      return;
    }
    this.sprite.anims.pause();
    scene.tweens.add({
      targets: this.sprite,
      scaleY: this.archetype.scale * 0.25,
      scaleX: this.archetype.scale * 1.35,
      duration: 90,
      ease: 'Quad.easeOut',
    });
    scene.tweens.add({
      targets: this.sprite,
      alpha: 0,
      delay: 380,
      duration: 260,
      onComplete: () => {
        this.sprite.destroy();
      },
    });
  }

  knockOut(): void {
    this.alive = false;
    this.glow?.setVisible(false);
    this.body.enable = false;
    this.sprite.setFlipY(true);
    const scene = this.sprite.scene;
    scene.tweens.chain({
      targets: this.sprite,
      tweens: [
        { y: this.sprite.y - 90, duration: 260, ease: 'Quad.easeOut' },
        { y: this.sprite.y + 800, duration: 900, ease: 'Quad.easeIn' },
      ],
      onComplete: () => {
        this.sprite.destroy();
      },
    });
  }

  destroyIfFallen(worldHeight: number): void {
    if (this.alive && this.sprite.y > worldHeight + 120) {
      this.alive = false;
      this.glow?.setVisible(false);
      this.sprite.destroy();
    }
  }
}
