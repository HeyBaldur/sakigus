import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alphaBox, cropAndScale, packSheet, unionBox, type SheetLayout } from './images.ts';
import { sliceHeroVideo, type HeroVideoSpec } from './heroVideo.ts';
import { framesIn, readZip } from './zip.ts';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const packsDirectory = resolve(projectRoot, 'Assets');
const outputDirectory = resolve(projectRoot, 'public', 'assets', 'vendor');

interface AnimationSpec {
  readonly key: string;
  readonly folder: string;
  readonly step: number;
}

interface CharacterSpec {
  readonly zip: string;
  readonly targetHeight: number;
  readonly animations: readonly AnimationSpec[];
}

const CHARACTERS: Readonly<Record<string, CharacterSpec>> = {
  mossSlime: {
    zip: 'Slimes.zip',
    targetHeight: 56,
    animations: [{ key: 'move', folder: 'SlimeGreen', step: 1 }],
  },
  emberSlime: {
    zip: 'Slimes.zip',
    targetHeight: 74,
    animations: [{ key: 'move', folder: 'SlimeOrange', step: 1 }],
  },
};

const writeAsset = (relativePath: string, bytes: Buffer | string): void => {
  const path = resolve(outputDirectory, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
};

const everyNth = <Item>(items: readonly Item[], step: number): Item[] =>
  items.filter((_, index) => index % step === 0);

const importAnimatedSet = async (
  frameSets: readonly { readonly key: string; readonly frames: readonly Buffer[] }[],
  targetHeight: number,
): Promise<Readonly<Record<string, { readonly image: Buffer; readonly layout: SheetLayout }>>> => {
  const boxes = await Promise.all(
    frameSets.flatMap((set) => set.frames.map((frame) => alphaBox(frame))),
  );
  const box = unionBox(boxes);
  const scale = targetHeight / box.height;
  const frameWidth = Math.round(box.width * scale);
  const result: Record<string, { readonly image: Buffer; readonly layout: SheetLayout }> = {};
  for (const set of frameSets) {
    const scaled = await Promise.all(
      set.frames.map((frame) => cropAndScale(frame, box, frameWidth, targetHeight)),
    );
    result[set.key] = await packSheet(scaled, frameWidth, targetHeight);
  }
  return result;
};

const importCharacters = async (manifest: Record<string, unknown>): Promise<void> => {
  for (const [name, spec] of Object.entries(CHARACTERS)) {
    const entries = readZip(resolve(packsDirectory, spec.zip), (entry) => entry.endsWith('.png'));
    const sets = spec.animations.map((animation) => ({
      key: animation.key,
      frames: everyNth(framesIn(entries, animation.folder), animation.step),
    }));
    const sheets = await importAnimatedSet(sets, spec.targetHeight);
    const layouts: Record<string, SheetLayout> = {};
    for (const [animation, sheet] of Object.entries(sheets)) {
      writeAsset(`characters/${name}-${animation}.png`, sheet.image);
      layouts[animation] = sheet.layout;
    }
    manifest[name] = layouts;
  }
};

const MUSIC: Readonly<Record<string, string>> = {
  forest: 'background.mp3',
  'sfx-cast': 'Short_cartoon_battle_#2-1796388188158.mp3',
};

const HERO_VIDEO_FILE = 'gemini_generated_video_81ff1363.mp4';

const HERO_VIDEO: HeroVideoSpec = {
  crop: { x: 200, y: 0, width: 1000, height: 720 },
  anchor: { x: 640, y: 656 },
  scale: 0.36,
  clips: {
    idle: { first: 8, last: 36, step: 1, frameRate: 24, loop: true },
    run: { first: 59, last: 84, step: 1, frameRate: 24, loop: true },
    jump: { first: 116, last: 131, step: 1, frameRate: 24, loop: false },
    attack: { first: 166, last: 188, step: 1, frameRate: 48, loop: false },
  },
  legs: { clip: 'run', name: 'runLegs', hip: 190 },
};

const importHeroVideo = async (manifest: Record<string, unknown>): Promise<void> => {
  const source = resolve(packsDirectory, HERO_VIDEO_FILE);
  if (!existsSync(source)) throw new Error(`Hero video ${HERO_VIDEO_FILE} is missing`);
  const result = await sliceHeroVideo(source, HERO_VIDEO);
  for (const [name, sheet] of Object.entries(result.sheets)) writeAsset(`hero/${name}.png`, sheet);
  manifest['hero'] = result.manifest;
};

const CREATURE_VIDEOS: Readonly<
  Record<string, { readonly file: string; readonly spec: HeroVideoSpec }>
> = {
  mossgrub: {
    file: 'gemini_generated_video_195915e4.mp4',
    spec: {
      crop: { x: 260, y: 60, width: 760, height: 580 },
      anchor: { x: 645, y: 575 },
      scale: 0.18,
      brightness: 1.2,
      key: { full: 140, solid: 90 },
      clips: {
        move: { first: 0, last: 47, step: 1, frameRate: 24, loop: true },
        defeat: { first: 104, last: 128, step: 1, frameRate: 30, loop: false },
      },
    },
  },
  thornback: {
    file: 'gemini_generated_video_71f7dbcd.mp4',
    spec: {
      crop: { x: 280, y: 100, width: 680, height: 530 },
      anchor: { x: 620, y: 600 },
      scale: 0.17,
      brightness: 1.2,
      key: { full: 140, solid: 90 },
      clips: {
        move: { first: 0, last: 47, step: 1, frameRate: 24, loop: true },
        curl: { first: 54, last: 78, step: 1, frameRate: 40, loop: false },
        roll: { first: 105, last: 129, step: 1, frameRate: 36, loop: true },
        uncurl: { first: 144, last: 165, step: 1, frameRate: 30, loop: false },
      },
    },
  },
};

const importCreatureVideos = async (manifest: Record<string, unknown>): Promise<void> => {
  for (const [name, creature] of Object.entries(CREATURE_VIDEOS)) {
    const source = resolve(packsDirectory, creature.file);
    if (!existsSync(source)) continue;
    const result = await sliceHeroVideo(source, creature.spec);
    for (const [clip, sheet] of Object.entries(result.sheets))
      writeAsset(`characters/${name}-${clip}.png`, sheet);
    manifest[name] = {
      anchorX: result.manifest.anchorX,
      anchorY: result.manifest.anchorY,
      animations: result.manifest.animations,
    };
  }
};

const importMusic = (): void => {
  for (const [track, file] of Object.entries(MUSIC)) {
    const source = resolve(packsDirectory, file);
    if (!existsSync(source)) continue;
    const target = resolve(outputDirectory, 'audio', `${track}.mp3`);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
};

const main = async (): Promise<void> => {
  if (!existsSync(packsDirectory)) {
    process.stdout.write('No Assets folder found; skipping third party packs.\n');
    return;
  }
  const manifest: Record<string, unknown> = {};
  await importCharacters(manifest);
  await importHeroVideo(manifest);
  await importCreatureVideos(manifest);
  importMusic();
  writeAsset('manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
  process.stdout.write(`Imported packs into ${outputDirectory}\n`);
};

await main();
