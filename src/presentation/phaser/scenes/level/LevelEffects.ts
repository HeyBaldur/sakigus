import Phaser from 'phaser';
import { GAME_FONT_FAMILY } from '../../../gameFont.ts';
import { forestKey } from '../forest/forestArt.ts';
import { DEPTH } from './levelDecor.ts';

const RUBBLE_CHUNKS = 14;
const RUBBLE_GRAVITY = 1900;
const RUBBLE_TINTS = [0xffffff, 0xd6c8b8, 0xa8a08f, 0x8c9a92] as const;

export class LevelEffects {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  glow(x: number, y: number, tint: number, scale: number, alpha: number): Phaser.GameObjects.Image {
    return this.scene.add
      .image(x, y, forestKey('glow'))
      .setTint(tint)
      .setScale(scale)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.pickups - 2);
  }

  footstepDust(x: number, y: number, amount: number): void {
    const puff = this.scene.add
      .particles(x, y - 4, forestKey('glow'), {
        speedX: { min: -140, max: 140 },
        speedY: { min: -60, max: -10 },
        lifespan: 420,
        scale: { start: 0.35, end: 0.05 },
        alpha: { start: 0.55, end: 0 },
        tint: 0xc9e6b0,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    puff.explode(amount);
    this.destroyLater(500, [puff]);
  }

  hardLandingDust(x: number, feetY: number): void {
    const y = feetY - 4;
    const sidePuffs = [-1, 1].map((side) =>
      this.scene.add
        .particles(x + side * 18, y, forestKey('glow'), {
          speedX: side < 0 ? { min: -460, max: -140 } : { min: 140, max: 460 },
          speedY: { min: -90, max: -10 },
          accelerationX: side * -420,
          gravityY: 140,
          lifespan: { min: 600, max: 1000 },
          scale: { start: 0.7, end: 0.25 },
          alpha: { start: 0.8, end: 0 },
          tint: [0xc9e6b0, 0xa9b89a, 0xd8e4c8],
          emitting: false,
        })
        .setDepth(DEPTH.hero - 1),
    );
    for (const puff of sidePuffs) puff.explode(22);
    const cloud = this.scene.add
      .particles(x, y - 6, forestKey('glow'), {
        speedX: { min: -160, max: 160 },
        speedY: { min: -40, max: -5 },
        lifespan: { min: 700, max: 1000 },
        scale: { start: 0.4, end: 0.9 },
        alpha: { start: 0.3, end: 0 },
        tint: 0xb8c9a8,
        emitting: false,
      })
      .setDepth(DEPTH.hero - 2);
    cloud.explode(12);
    this.destroyLater(1100, [...sidePuffs, cloud]);
  }

  sparkle(x: number, y: number, tint: number): void {
    const emitter = this.scene.add
      .particles(x, y, forestKey('glow'), {
        speed: { min: 80, max: 260 },
        lifespan: 520,
        scale: { start: 0.35, end: 0 },
        tint,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    emitter.explode(16);
    this.destroyLater(700, [emitter]);
  }

  floatingScore(x: number, y: number, points: number): void {
    const text = this.scene.add
      .text(x, y, String(points), {
        fontFamily: GAME_FONT_FAMILY,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#FFF4C8',
        stroke: '#05110C',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects);
    this.scene.tweens.add({
      targets: text,
      y: y - 60,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeOut',
      onComplete: () => {
        text.destroy();
      },
    });
  }

  risingMist(x: number, feetY: number): void {
    const mist = this.scene.add
      .particles(x, feetY - 40, forestKey('glow'), {
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Rectangle(-22, -40, 44, 70),
          quantity: 1,
        },
        lifespan: { min: 900, max: 1500 },
        speedY: { min: -90, max: -40 },
        speedX: { min: -18, max: 18 },
        scale: { start: 0.34, end: 0.05 },
        alpha: { start: 0.7, end: 0 },
        tint: [0xd8fff4, 0x9ff2e0, 0xb7c8ff],
        blendMode: Phaser.BlendModes.ADD,
        frequency: 18,
        duration: 1000,
      })
      .setDepth(DEPTH.effects);
    this.destroyLater(2600, [mist]);
  }

  poppedGem(x: number, y: number): void {
    const gem = this.scene.add
      .image(x, y + 20, forestKey('gem'))
      .setDepth(DEPTH.effects)
      .setScale(0.8);
    this.scene.tweens.add({
      targets: gem,
      y: y - 70,
      scaleX: { from: 0.8, to: -0.8 },
      duration: 320,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        gem.destroy();
      },
    });
  }

  brickRubble(x: number, y: number): void {
    for (let index = 0; index < RUBBLE_CHUNKS; index += 1) {
      this.flingChunk(x, y, index < RUBBLE_CHUNKS / 2);
    }
    const dust = this.scene.add
      .particles(x, y, forestKey('glow'), {
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Rectangle(-30, -30, 60, 60),
          quantity: 1,
        },
        lifespan: { min: 500, max: 900 },
        speed: { min: 30, max: 140 },
        gravityY: 120,
        scale: { start: 0.3, end: 0.6 },
        alpha: { start: 0.45, end: 0 },
        tint: [0x8a9690, 0x6f7b76, 0xa9b2a8],
        emitting: false,
      })
      .setDepth(DEPTH.effects - 0.5);
    dust.explode(18);
    const grit = this.scene.add
      .particles(x, y, forestKey('shard'), {
        lifespan: { min: 500, max: 800 },
        speed: { min: 160, max: 380 },
        angle: { min: 200, max: 340 },
        gravityY: 1800,
        rotate: { min: 0, max: 360 },
        scale: { min: 0.15, max: 0.3 },
        tint: [...RUBBLE_TINTS],
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    grit.explode(16);
    this.destroyLater(1300, [dust, grit]);
  }

  celebrationRain(x: number, y: number, tints: readonly number[]): void {
    this.scene.add
      .particles(x, y, forestKey('glow'), {
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Rectangle(-420, 0, 840, 20),
          quantity: 1,
        },
        lifespan: 2600,
        speedY: { min: 60, max: 140 },
        speedX: { min: -30, max: 30 },
        scale: { start: 0.22, end: 0.05 },
        tint: [...tints],
        blendMode: Phaser.BlendModes.ADD,
        frequency: 40,
      })
      .setDepth(DEPTH.effects);
  }

  private flingChunk(x: number, y: number, big: boolean): void {
    const chunk = this.scene.add
      .image(x + Phaser.Math.Between(-22, 22), y + Phaser.Math.Between(-22, 22), forestKey('shard'))
      .setScale(big ? Phaser.Math.FloatBetween(0.9, 1.5) : Phaser.Math.FloatBetween(0.35, 0.75))
      .setAngle(Phaser.Math.Between(0, 359))
      .setTint(Phaser.Utils.Array.GetRandom([...RUBBLE_TINTS]))
      .setDepth(DEPTH.effects);
    const velocityX = (chunk.x - x) * 9 + Phaser.Math.Between(-120, 120);
    const velocityY = Phaser.Math.Between(big ? -520 : -680, big ? -220 : -300);
    const spin = Phaser.Math.Between(-900, 900);
    const startX = chunk.x;
    const startY = chunk.y;
    const startAngle = chunk.angle;
    const lifetime = Phaser.Math.FloatBetween(0.8, 1.2);
    this.scene.tweens.addCounter({
      from: 0,
      to: lifetime,
      duration: lifetime * 1000,
      onUpdate: (tween) => {
        const time = tween.getValue() ?? 0;
        chunk
          .setPosition(
            startX + velocityX * time,
            startY + velocityY * time + 0.5 * RUBBLE_GRAVITY * time * time,
          )
          .setAngle(startAngle + spin * time)
          .setAlpha(Math.min(1, (lifetime - time) * 4));
      },
      onComplete: () => {
        chunk.destroy();
      },
    });
  }

  private destroyLater(delayMs: number, objects: readonly Phaser.GameObjects.GameObject[]): void {
    this.scene.time.delayedCall(delayMs, () => {
      for (const object of objects) object.destroy();
    });
  }
}
