import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../displayConfig.ts';
import {
  BACKDROP_LAYERS,
  CREATURE_SPRITES,
  ENEMY_SPRITES,
  FOREST_PATH,
  FOREST_SPRITES,
  HERO_FRAME,
  HERO_FRAME_KEY,
  HERO_ANIMATIONS,
  TERRAIN_KEY,
  VENDOR_MANIFEST_KEY,
  VENDOR_PATH,
  enemySheetKey,
  forestKey,
  heroSheetKey,
  type SheetLayout,
  type VendorManifest,
} from './forest/forestArt.ts';
import { TITLE_SCENE_KEY } from './TitleScene.ts';

export const BOOT_SCENE_KEY = 'boot';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: BOOT_SCENE_KEY });
  }

  preload(): void {
    this.load.json(VENDOR_MANIFEST_KEY, `${VENDOR_PATH}/manifest.json`);
    this.load.svg(TERRAIN_KEY, `${FOREST_PATH}/terrain.svg`, { width: 256, height: 256 });
    for (const layer of BACKDROP_LAYERS) {
      this.load.svg(forestKey(layer.name), `${FOREST_PATH}/${layer.name}.svg`, {
        width: LOGICAL_WIDTH,
        height: LOGICAL_HEIGHT,
      });
    }
    for (const [name, size] of Object.entries(FOREST_SPRITES)) {
      this.load.svg(forestKey(name), `${FOREST_PATH}/${name}.svg`, size);
    }
    this.load.once(`filecomplete-json-${VENDOR_MANIFEST_KEY}`, () => {
      this.queueVendorSheets(this.cache.json.get(VENDOR_MANIFEST_KEY) as VendorManifest);
    });
  }

  create(): void {
    const manifest = this.cache.json.get(VENDOR_MANIFEST_KEY) as VendorManifest;
    for (const animation of HERO_ANIMATIONS) {
      const sheet = manifest.hero.animations[animation];
      this.createAnimation(heroSheetKey(animation), sheet, sheet.frameRate, sheet.loop);
    }
    if (!this.textures.exists(HERO_FRAME_KEY)) {
      this.make
        .graphics()
        .generateTexture(HERO_FRAME_KEY, HERO_FRAME.width, HERO_FRAME.height)
        .destroy();
    }
    for (const enemy of ENEMY_SPRITES)
      this.createAnimation(enemySheetKey(enemy), manifest[enemy].move, 30, true);
    for (const creature of CREATURE_SPRITES) {
      for (const [clip, sheet] of Object.entries(manifest[creature]?.animations ?? {}))
        this.createAnimation(enemySheetKey(creature, clip), sheet, sheet.frameRate, sheet.loop);
    }
    this.scene.start(TITLE_SCENE_KEY);
  }

  private queueVendorSheets(manifest: VendorManifest): void {
    for (const animation of HERO_ANIMATIONS) {
      this.loadSheet(
        heroSheetKey(animation),
        `hero/${animation}.png`,
        manifest.hero.animations[animation],
      );
    }
    for (const enemy of ENEMY_SPRITES) {
      this.loadSheet(enemySheetKey(enemy), `characters/${enemy}-move.png`, manifest[enemy].move);
    }
    for (const creature of CREATURE_SPRITES) {
      for (const [clip, sheet] of Object.entries(manifest[creature]?.animations ?? {}))
        this.loadSheet(enemySheetKey(creature, clip), `characters/${creature}-${clip}.png`, sheet);
    }
  }

  private loadSheet(key: string, file: string, layout: SheetLayout): void {
    this.load.spritesheet(key, `${VENDOR_PATH}/${file}`, {
      frameWidth: layout.frameWidth,
      frameHeight: layout.frameHeight,
      endFrame: layout.frameCount - 1,
    });
  }

  private createAnimation(
    key: string,
    layout: SheetLayout,
    frameRate: number,
    loops: boolean,
  ): void {
    if (this.anims.exists(key)) return;
    this.anims.create({
      key,
      frames: this.anims.generateFrameNumbers(key, { start: 0, end: layout.frameCount - 1 }),
      frameRate,
      repeat: loops ? -1 : 0,
    });
  }
}
