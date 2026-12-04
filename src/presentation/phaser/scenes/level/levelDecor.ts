import Phaser from 'phaser';
import {
  TILE_SIZE,
  isSolid,
  type LevelDefinition,
} from '../../../../domain/level/LevelDefinition.ts';
import { forestKey } from '../forest/forestArt.ts';

const PLANTS = ['tuftGrass', 'tuftGrass', 'tuftFern', 'tuftBloom'] as const;
const BUSHES = ['bushWide', 'bushTall', 'bushSmall'] as const;
const FOREGROUND_FRONDS = ['frondA', 'frondB'] as const;
const HANG_DEPTH = { solid: 60, thin: 46 } as const;

export const GROUND_INSET = 18;
export const ACTOR_FEET = 27;

export const DEPTH = {
  silhouettes: 5,
  hanging: 8,
  terrain: 10,
  plantsBack: 12,
  pickups: 20,
  enemies: 30,
  hero: 40,
  effects: 50,
  foreground: 60,
  vignette: 70,
} as const;

const seededRandom = (seed: number): Phaser.Math.RandomDataGenerator =>
  new Phaser.Math.RandomDataGenerator([String(seed)]);

const isSurface = (level: LevelDefinition, column: number, row: number): boolean =>
  isSolid(level, column, row) && !isSolid(level, column, row - 1) && row > 0;

const occupiedColumns = (level: LevelDefinition): ReadonlySet<string> =>
  new Set(level.entities.map((entity) => `${String(entity.column)}:${String(entity.row + 1)}`));

const sway = (
  scene: Phaser.Scene,
  target: Phaser.GameObjects.Image,
  degrees: number,
  duration: number,
): void => {
  target.setAngle(-degrees);
  scene.tweens.add({
    targets: target,
    angle: degrees,
    duration,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
    delay: Phaser.Math.Between(0, duration),
  });
};

const PIT_FADE = 64;

const surfaceRow = (level: LevelDefinition, column: number): number => {
  let row = level.rows - 1;
  while (row > 0 && isSolid(level, column, row - 1)) row -= 1;
  return row;
};

const addPitShadows = (scene: Phaser.Scene, level: LevelDefinition): void => {
  const bottom = level.rows - 1;
  const shade = scene.add.graphics().setDepth(DEPTH.silhouettes + 1);
  let start = -1;
  for (let column = 0; column <= level.columns; column += 1) {
    const open = column < level.columns && !isSolid(level, column, bottom);
    if (open && start < 0) start = column;
    if (!open && start >= 0) {
      const top = Math.max(surfaceRow(level, start - 1), surfaceRow(level, column));
      const x = start * TILE_SIZE;
      const width = (column - start) * TILE_SIZE;
      const y = top * TILE_SIZE + GROUND_INSET + 6;
      shade.fillGradientStyle(0x020604, 0x020604, 0x020604, 0x020604, 0, 0, 1, 1);
      shade.fillRect(x, y, width, PIT_FADE);
      shade.fillStyle(0x020604, 1);
      shade.fillRect(x, y + PIT_FADE, width, level.rows * TILE_SIZE);
      start = -1;
    }
  }
};

export const addLevelDecor = (scene: Phaser.Scene, level: LevelDefinition): void => {
  const random = seededRandom(level.columns * 31 + level.rows);
  const worldWidth = level.columns * TILE_SIZE;
  const worldHeight = level.rows * TILE_SIZE;
  for (let x = -200; x < worldWidth * 0.8 + 400; x += random.between(200, 340)) {
    const bush = scene.add
      .image(x, worldHeight + 10, forestKey(random.pick([...BUSHES])))
      .setOrigin(0.5, 1)
      .setScrollFactor(0.8, 1)
      .setScale(random.realInRange(0.9, 1.25))
      .setFlipX(random.frac() < 0.5)
      .setDepth(DEPTH.silhouettes);
    scene.tweens.add({
      targets: bush,
      scaleY: bush.scaleY * 1.04,
      scaleX: bush.scaleX * 0.98,
      duration: random.between(1800, 2800),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
  addPitShadows(scene, level);
  const occupied = occupiedColumns(level);
  for (let column = 0; column < level.columns; column += 1) {
    for (let row = 1; row < level.rows; row += 1) {
      if (
        isSurface(level, column, row) &&
        isSurface(level, column - 1, row) &&
        isSurface(level, column + 1, row) &&
        !occupied.has(`${String(column)}:${String(row)}`) &&
        random.frac() < 0.3
      ) {
        const plant = scene.add
          .image(
            column * TILE_SIZE + TILE_SIZE / 2 + random.between(-16, 16),
            row * TILE_SIZE + 22,
            forestKey(random.pick([...PLANTS])),
          )
          .setOrigin(0.5, 1)
          .setScale(random.realInRange(0.55, 0.8))
          .setFlipX(random.frac() < 0.5)
          .setDepth(DEPTH.plantsBack);
        sway(scene, plant, random.realInRange(1.5, 3), random.between(1800, 2800));
      }
      const hangsBelow =
        isSolid(level, column, row) && !isSolid(level, column, row + 1) && row + 1 < level.rows;
      if (hangsBelow && random.frac() < 0.35) {
        const thin = !isSolid(level, column, row - 1) && row > 0;
        const vine = scene.add
          .image(
            column * TILE_SIZE + TILE_SIZE / 2,
            row * TILE_SIZE + (thin ? HANG_DEPTH.thin : HANG_DEPTH.solid),
            forestKey('vineLeafy'),
          )
          .setOrigin(0.5, 0)
          .setFlipX(random.frac() < 0.5)
          .setScale(random.realInRange(0.45, 0.75))
          .setDepth(DEPTH.hanging);
        sway(scene, vine, random.realInRange(3, 7), random.between(1600, 2600));
      }
    }
  }
  for (let x = 300; x < worldWidth; x += random.between(700, 1200)) {
    const leaf = scene.add
      .image(x, -40, forestKey(random.pick([...FOREGROUND_FRONDS])))
      .setOrigin(0.5, 0)
      .setScrollFactor(1.3, 1)
      .setScale(random.realInRange(0.6, 0.85))
      .setFlipX(random.frac() < 0.5)
      .setDepth(DEPTH.foreground);
    sway(scene, leaf, random.realInRange(4, 8), random.between(2200, 3400));
  }
};
