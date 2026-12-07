import Phaser from 'phaser';
import type { ActionSnapshot } from '../../../../domain/input/GameAction.ts';
import type { MovementTuning } from '../../../../domain/player/MovementTuning.ts';
import {
  INITIAL_MOTOR_STATE,
  bounceFromStomp,
  stepMotor,
  type MotorEvent,
  type MotorState,
} from '../../../../domain/player/PlayerMotor.ts';
import type { PowerLevel } from '../../../../domain/run/RunState.ts';
import { HERO_FRAME_KEY, forestKey } from '../forest/forestArt.ts';
import { HeroAvatar, type AvatarPose } from './HeroAvatar.ts';

const FRAME_WIDTH = 83;
const BODY_WIDTH = 40;
const BODY_HEIGHT = 88;
const BODY_TOP = 4;
const SCALE: Readonly<Record<PowerLevel, number>> = { base: 0.74, grown: 1, spark: 1 };
const GLOW_TINT: Readonly<Record<PowerLevel, number>> = {
  base: 0x9fd8ff,
  grown: 0x9fd8ff,
  spark: 0xc39bff,
};
const GLOW_ALPHA: Readonly<Record<PowerLevel, number>> = { base: 0.35, grown: 0.35, spark: 0.7 };
const INVULNERABLE_SECONDS = 1.8;
const CELEBRATION_HOP = 34;
export const FEET_DROP = 16;
export const BLOCK_FEET_DROP = -13;
export const LOG_FEET_DROP = 8;
const DROP_EASE = 24;

export type HeroBody = Phaser.Physics.Arcade.Body;

const HARD_LANDING_SPEED = 700;

export class Hero {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly tuning: MovementTuning;
  private motor: MotorState = INITIAL_MOTOR_STATE;
  private diving = false;
  private landedHard = false;
  private invulnerableFor = 0;
  private power: PowerLevel = 'base';
  private readonly avatar: HeroAvatar;
  private pose: AvatarPose = 'idle';
  private airProgress = 0;
  private speedRatio = 0;
  private scripted = false;
  private feetDrop = FEET_DROP;
  private surfaceDrop: (x: number, y: number) => number = () => FEET_DROP;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    tuning: MovementTuning,
    power: PowerLevel,
  ) {
    this.tuning = tuning;
    this.glow = scene.add
      .image(x, y, forestKey('glow'))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0x9fd8ff)
      .setAlpha(0.35)
      .setScale(3.2);
    this.sprite = scene.physics.add
      .sprite(x, y, HERO_FRAME_KEY)
      .setOrigin(0.5, 1)
      .setVisible(false);
    this.avatar = new HeroAvatar(scene, x, y);
    const body = this.body;
    body.setAllowGravity(false);
    body.setSize(BODY_WIDTH, BODY_HEIGHT, false);
    body.setOffset((FRAME_WIDTH - BODY_WIDTH) / 2, BODY_TOP);
    body.setMaxVelocity(2000, 2000);
    this.setPower(power, false);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.syncRig);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.syncRig);
    });
    this.syncRig();
  }

  setFeetDropProbe(probe: (x: number, y: number) => number): void {
    this.surfaceDrop = probe;
  }

  private readonly syncRig = (): void => {
    const sprite = this.sprite;
    const target = this.grounded ? this.surfaceDrop(sprite.x, sprite.y) : FEET_DROP;
    const ease = Math.min(1, (sprite.scene.game.loop.delta / 1000) * DROP_EASE);
    this.feetDrop += (target - this.feetDrop) * ease;
    this.avatar.update(this.pose, this.speedRatio, this.airProgress);
    this.avatar.place(
      sprite.x,
      sprite.y + this.feetDrop * sprite.scaleY,
      HeroAvatar.scaleFor(sprite.scaleX) * (sprite.flipX ? -1 : 1),
      HeroAvatar.scaleFor(sprite.scaleY),
      sprite.angle,
      sprite.alpha,
      sprite.depth,
    );
  };

  get body(): HeroBody {
    return this.sprite.body as HeroBody;
  }

  get grounded(): boolean {
    return this.motor.grounded;
  }

  get isInvulnerable(): boolean {
    return this.invulnerableFor > 0;
  }

  get facing(): -1 | 1 {
    return this.motor.facing;
  }

  get hardLanding(): boolean {
    return this.landedHard;
  }

  get falling(): boolean {
    return this.body.velocity.y > 0;
  }

  step(actions: ActionSnapshot, deltaSeconds: number): readonly MotorEvent[] {
    const direction =
      actions.moveLeft.held === actions.moveRight.held ? 0 : actions.moveLeft.held ? -1 : 1;
    const body = this.body;
    const impactSpeed = this.motor.velocityY;
    const result = stepMotor(
      this.tuning,
      this.motor,
      {
        direction,
        run: actions.run.held,
        jumpPressed: actions.jump.pressed,
        jumpHeld: actions.jump.held,
        fastFall: actions.down.held,
      },
      {
        grounded: body.blocked.down || body.touching.down,
        hitCeiling: body.blocked.up || body.touching.up,
      },
      deltaSeconds,
    );
    this.motor = result.state;
    this.landedHard =
      result.events.includes('landed') && this.diving && impactSpeed >= HARD_LANDING_SPEED;
    if (result.events.includes('jumped') || this.motor.grounded) this.diving = false;
    else if (actions.down.held) this.diving = true;
    body.setVelocity(this.motor.velocityX, this.motor.velocityY);
    this.updateVisuals(deltaSeconds, result.events);
    return result.events;
  }

  bounce(jumpHeld: boolean): void {
    this.motor = bounceFromStomp(this.tuning, this.motor, jumpHeld);
    this.body.setVelocityY(this.motor.velocityY);
  }

  setPower(power: PowerLevel, animate: boolean): void {
    this.power = power;
    this.glow.setTint(GLOW_TINT[power]).setAlpha(GLOW_ALPHA[power]);
    const target = SCALE[power];
    if (!animate) {
      this.sprite.setScale(target);
      return;
    }
    const from = this.sprite.scaleY;
    this.sprite.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 600,
      onUpdate: (tween) => {
        const progress = tween.getValue() ?? 1;
        const pulse = Math.floor(progress * 8) % 2 === 0 ? from : target;
        this.sprite.setScale(progress >= 1 ? target : pulse);
      },
    });
  }

  get animationFrame(): string {
    return this.avatar.frameLabel;
  }

  get isCasting(): boolean {
    return this.avatar.isCasting;
  }

  playCastSwing(onRelease: (x: number, y: number, facing: -1 | 1) => void): void {
    this.avatar.cast(onRelease);
    this.squash(1.08, 0.95);
  }

  makeInvulnerable(): void {
    this.invulnerableFor = INVULNERABLE_SECONDS;
  }

  freeze(): void {
    this.body.setVelocity(0, 0);
    this.body.enable = false;
    this.scripted = true;
  }

  evaporate(onDone: () => void): void {
    this.freeze();
    this.invulnerableFor = 0;
    this.sprite.setAlpha(1);
    this.avatar.setTint(0xd8fff4);
    const scene = this.sprite.scene;
    scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(SCALE[this.power]).setAngle(0);
    scene.tweens.add({ targets: this.glow, alpha: 0, duration: 500 });
    scene.tweens.add({
      targets: this.sprite,
      alpha: 0,
      delay: 120,
      duration: 900,
      ease: 'Sine.easeInOut',
      onComplete: onDone,
    });
  }

  fallAway(onDone: () => void): void {
    this.freeze();
    this.pose = 'fall';
    this.sprite.scene.tweens.add({
      targets: this.sprite,
      y: this.sprite.y + 320,
      duration: 420,
      ease: 'Quad.easeIn',
      onComplete: onDone,
    });
  }

  celebrateAt(targetX: number, floorY: number, onArrive: () => void): void {
    const groundY = floorY + (this.sprite.y - this.body.bottom);
    const airborne = this.sprite.y < groundY - 1;
    this.freeze();
    this.invulnerableFor = 0;
    this.sprite.setAlpha(1).setAngle(0);
    this.pose = airborne ? 'fall' : 'run';
    this.airProgress = 0.6;
    this.speedRatio = 0.2;
    const scene = this.sprite.scene;
    const fallTime = airborne ? Math.sqrt((2 * (groundY - this.sprite.y)) / 2600) * 1000 : 0;
    const walkTime = Math.abs(targetX - this.sprite.x) * 4;
    const duration = Math.max(220, fallTime, walkTime);
    scene.tweens.add({ targets: this.sprite, x: targetX, duration, ease: 'Linear' });
    scene.tweens.add({
      targets: this.sprite,
      y: groundY,
      duration,
      ease: airborne ? 'Quad.easeIn' : 'Linear',
      onComplete: () => {
        this.pose = 'idle';
        this.speedRatio = 0;
        if (airborne) this.squash(1.12, 0.9);
        onArrive();
        this.hopForJoy(groundY);
      },
    });
  }

  private hopForJoy(groundY: number): void {
    this.sprite.scene.tweens.chain({
      targets: this.sprite,
      delay: 600,
      loop: -1,
      loopDelay: 320,
      tweens: [
        {
          y: groundY - CELEBRATION_HOP,
          duration: 230,
          ease: 'Quad.easeOut',
          onStart: () => {
            this.pose = 'rise';
            this.airProgress = 0.4;
          },
        },
        {
          y: groundY,
          duration: 210,
          ease: 'Quad.easeIn',
          onStart: () => {
            this.pose = 'fall';
          },
          onComplete: () => {
            this.pose = 'idle';
            this.squash(1.12, 0.9);
          },
        },
      ],
    });
  }

  syncGlow(): void {
    this.glow.setPosition(this.sprite.x, this.sprite.y - this.sprite.displayHeight * 0.55);
  }

  destroy(): void {
    this.glow.destroy();
    this.avatar.destroy();
    this.sprite.destroy();
  }

  private updateVisuals(deltaSeconds: number, events: readonly MotorEvent[]): void {
    this.sprite.setFlipX(this.motor.facing < 0);
    if (this.invulnerableFor > 0) {
      this.invulnerableFor = Math.max(0, this.invulnerableFor - deltaSeconds);
      this.sprite.setAlpha(
        this.invulnerableFor === 0 ? 1 : Math.floor(this.invulnerableFor * 14) % 2 === 0 ? 0.25 : 1,
      );
    }
    if (events.includes('landed'))
      this.squash(this.landedHard ? 1.22 : 1.1, this.landedHard ? 0.8 : 0.9);
    if (events.includes('jumped')) this.squash(0.92, 1.08);
    if (this.scripted) return;
    const speed = Math.abs(this.motor.velocityX);
    this.speedRatio = Phaser.Math.Clamp(
      (speed - this.tuning.walkSpeed) / Math.max(1, this.tuning.runSpeed - this.tuning.walkSpeed),
      0,
      1,
    );
    if (!this.motor.grounded) {
      const rising = this.motor.velocityY < 0;
      this.pose = rising ? 'rise' : 'fall';
      this.airProgress = Phaser.Math.Clamp(
        rising
          ? 1 + this.motor.velocityY / this.tuning.jumpVelocity
          : this.motor.velocityY / this.tuning.jumpVelocity,
        0,
        0.999,
      );
      this.sprite.setAngle(0);
      return;
    }
    this.sprite.setAngle((this.motor.velocityX / this.tuning.runSpeed) * 4);
    this.pose = speed < 12 ? 'idle' : 'run';
  }

  private squash(scaleX: number, scaleY: number): void {
    const base = SCALE[this.power];
    this.sprite.setScale(base * scaleX, base * scaleY);
    this.sprite.scene.tweens.add({
      targets: this.sprite,
      scaleX: base,
      scaleY: base,
      duration: 160,
      ease: 'Quad.easeOut',
    });
  }
}
