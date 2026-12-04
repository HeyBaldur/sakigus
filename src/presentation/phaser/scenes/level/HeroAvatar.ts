import Phaser from 'phaser';
import { VENDOR_MANIFEST_KEY, heroSheetKey, type VendorManifest } from '../forest/forestArt.ts';

export type AvatarPose = 'idle' | 'run' | 'rise' | 'fall';

const DISPLAY_SCALE = 0.72;
const RISE_FRAMES = 8;
const RELEASE_FRAME = 9;
const STAFF_TIP = { x: 147, y: -84 } as const;

export class HeroAvatar {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly legs: Phaser.GameObjects.Sprite;
  private readonly hipHeight: number;
  private readonly jumpFrames: number;
  private runTimeScale = 1;
  private casting = false;
  private onRelease: ((x: number, y: number, facing: -1 | 1) => void) | undefined;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    const manifest = scene.cache.json.get(VENDOR_MANIFEST_KEY) as VendorManifest;
    this.jumpFrames = manifest.hero.animations.jump.frameCount;
    this.sprite = scene.add
      .sprite(x, y, heroSheetKey('idle'))
      .setOrigin(manifest.hero.anchorX, manifest.hero.anchorY)
      .play(heroSheetKey('idle'));
    this.legs = scene.add
      .sprite(x, y, heroSheetKey('runLegs'))
      .setOrigin(manifest.hero.anchorX, manifest.hero.anchorY)
      .setVisible(false);
    this.hipHeight = Math.round(manifest.hero.hipY * manifest.hero.animations.run.frameHeight);
    this.sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + heroSheetKey('attack'), () => {
      this.casting = false;
      this.release();
      this.splitBody(false);
    });
    this.sprite.on(
      Phaser.Animations.Events.ANIMATION_UPDATE,
      (animation: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
        if (animation.key === heroSheetKey('attack') && frame.index - 1 >= RELEASE_FRAME)
          this.release();
      },
    );
  }

  static scaleFor(powerScale: number): number {
    return powerScale * DISPLAY_SCALE;
  }

  get frameLabel(): string {
    return `${this.sprite.anims.currentAnim?.key ?? ''}:${this.sprite.frame.name}`;
  }

  get isCasting(): boolean {
    return this.casting;
  }

  cast(onRelease: (x: number, y: number, facing: -1 | 1) => void): void {
    this.release();
    const running = this.sprite.anims.currentAnim?.key === heroSheetKey('run');
    if (running && !this.legs.visible)
      this.legs.play({
        key: heroSheetKey('runLegs'),
        startFrame: this.sprite.anims.currentFrame?.index
          ? this.sprite.anims.currentFrame.index - 1
          : 0,
        timeScale: this.runTimeScale,
      });
    this.casting = true;
    this.onRelease = onRelease;
    this.sprite.play(heroSheetKey('attack'));
    this.splitBody(running);
  }

  place(
    x: number,
    y: number,
    scaleX: number,
    scaleY: number,
    angle: number,
    alpha: number,
    depth: number,
  ): void {
    for (const part of [this.sprite, this.legs])
      part
        .setPosition(x, y)
        .setScale(scaleX, scaleY)
        .setAngle(angle)
        .setAlpha(alpha)
        .setDepth(depth);
  }

  private splitBody(split: boolean): void {
    if (split === this.legs.visible) return;
    if (split) {
      if (!this.legs.anims.isPlaying)
        this.legs.play({ key: heroSheetKey('runLegs'), timeScale: this.runTimeScale });
      this.legs.setVisible(true);
      this.sprite.setCrop(0, 0, this.sprite.frame.realWidth, this.hipHeight);
      return;
    }
    const resumeFrame = this.legs.anims.currentFrame?.index;
    this.legs.anims.stop();
    this.legs.setVisible(false);
    this.sprite.setCrop();
    if (!this.casting && resumeFrame !== undefined)
      this.sprite.play({
        key: heroSheetKey('run'),
        startFrame: resumeFrame - 1,
        timeScale: this.runTimeScale,
      });
  }

  private release(): void {
    const callback = this.onRelease;
    if (callback === undefined) return;
    this.onRelease = undefined;
    const sprite = this.sprite;
    callback(
      sprite.x + STAFF_TIP.x * sprite.scaleX,
      sprite.y + STAFF_TIP.y * Math.abs(sprite.scaleY),
      sprite.scaleX < 0 ? -1 : 1,
    );
  }

  setTint(color: number | undefined): void {
    for (const part of [this.sprite, this.legs]) {
      if (color === undefined) part.clearTint();
      else part.setTint(color);
    }
  }

  update(pose: AvatarPose, speedRatio: number, airProgress: number): void {
    this.runTimeScale = 1.35 + speedRatio * 0.75;
    if (this.casting) {
      this.splitBody(pose === 'run');
      this.legs.anims.timeScale = this.runTimeScale;
      return;
    }
    if (pose === 'rise' || pose === 'fall') {
      const key = heroSheetKey('jump');
      if (this.sprite.anims.currentAnim?.key !== key) this.sprite.play(key);
      this.sprite.anims.pause();
      const frame =
        pose === 'rise'
          ? Math.floor(airProgress * RISE_FRAMES)
          : RISE_FRAMES + Math.floor(airProgress * (this.jumpFrames - RISE_FRAMES));
      this.sprite.setFrame(Phaser.Math.Clamp(frame, 0, this.jumpFrames - 1));
      return;
    }
    const key = heroSheetKey(pose);
    this.sprite.play(key, true);
    this.sprite.anims.timeScale = pose === 'run' ? this.runTimeScale : 1;
  }

  destroy(): void {
    this.legs.destroy();
    this.sprite.destroy();
  }
}
