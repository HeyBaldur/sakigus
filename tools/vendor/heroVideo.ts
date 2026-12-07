import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { extractLegs } from './heroLegs.ts';
import { packSheet, type SheetLayout } from './images.ts';

export interface VideoClip {
  readonly first: number;
  readonly last: number;
  readonly step: number;
  readonly frameRate: number;
  readonly loop: boolean;
  readonly blend?: number;
}

export interface HeroVideoSpec {
  readonly crop: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly anchor: { readonly x: number; readonly y: number };
  readonly scale: number;
  readonly brightness?: number;
  readonly key?: ChromaKey;
  readonly clips: Readonly<Record<string, VideoClip>>;
  readonly legs?: { readonly clip: string; readonly name: string; readonly hip: number };
}

export interface HeroVideoSheets {
  readonly sheets: Readonly<Record<string, Buffer>>;
  readonly manifest: {
    readonly anchorX: number;
    readonly anchorY: number;
    readonly hipY: number;
    readonly animations: Readonly<
      Record<string, SheetLayout & { readonly frameRate: number; readonly loop: boolean }>
    >;
  };
}

export interface ChromaKey {
  readonly full: number;
  readonly solid: number;
}

const DEFAULT_KEY: ChromaKey = { full: 72, solid: 28 };

const chromaKey = (rgb: Buffer, pixels: number, key: ChromaKey): Buffer => {
  const rgba = Buffer.alloc(pixels * 4);
  for (let index = 0; index < pixels; index += 1) {
    const red = rgb[index * 3] ?? 0;
    const green = rgb[index * 3 + 1] ?? 0;
    const blue = rgb[index * 3 + 2] ?? 0;
    const spill = green - Math.max(red, blue);
    const alpha =
      spill >= key.full
        ? 0
        : spill <= key.solid
          ? 255
          : Math.round((255 * (key.full - spill)) / (key.full - key.solid));
    const despill = spill > key.solid - DEFAULT_KEY.solid;
    rgba[index * 4] = red;
    rgba[index * 4 + 1] = despill ? Math.max(red, blue) + Math.round(spill * 0.25) : green;
    rgba[index * 4 + 2] = blue;
    rgba[index * 4 + 3] = alpha;
  }
  return rgba;
};

const extractFrames = (video: string, spec: HeroVideoSpec, directory: string): void => {
  const { crop } = spec;
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-i',
      video,
      '-vf',
      `crop=${String(crop.width)}:${String(crop.height)}:${String(crop.x)}:${String(crop.y)}`,
      join(directory, 'frame%04d.png'),
    ],
    { stdio: 'inherit' },
  );
};

const keyedFrame = async (
  directory: string,
  index: number,
  spec: HeroVideoSpec,
): Promise<Buffer> => {
  const file = join(directory, `frame${String(index + 1).padStart(4, '0')}.png`);
  const { data, info } = await sharp(readFileSync(file))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const width = Math.round(info.width * spec.scale);
  const height = Math.round(info.height * spec.scale);
  return sharp(chromaKey(data, info.width * info.height, spec.key ?? DEFAULT_KEY), {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .resize(width, height, { kernel: 'lanczos3' })
    .modulate({ brightness: spec.brightness ?? 1 })
    .png()
    .toBuffer();
};

const blendFrames = async (base: Buffer, lead: Buffer, weight: number): Promise<Buffer> => {
  const first = await sharp(base).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const second = await sharp(lead).ensureAlpha().raw().toBuffer();
  const mixed = Buffer.alloc(first.data.length);
  for (let pixel = 0; pixel < first.data.length; pixel += 4) {
    const alphaA = ((first.data[pixel + 3] ?? 0) / 255) * (1 - weight);
    const alphaB = ((second[pixel + 3] ?? 0) / 255) * weight;
    const alpha = alphaA + alphaB;
    for (let channel = 0; channel < 3; channel += 1) {
      const value =
        alpha === 0
          ? 0
          : ((first.data[pixel + channel] ?? 0) * alphaA +
              (second[pixel + channel] ?? 0) * alphaB) /
            alpha;
      mixed[pixel + channel] = Math.round(value);
    }
    mixed[pixel + 3] = Math.round(alpha * 255);
  }
  return sharp(mixed, {
    raw: { width: first.info.width, height: first.info.height, channels: 4 },
  })
    .png()
    .toBuffer();
};

const closeLoop = async (
  frames: Buffer[],
  clip: VideoClip,
  directory: string,
  spec: HeroVideoSpec,
): Promise<void> => {
  const span = Math.min(clip.blend ?? 0, clip.first, frames.length - 1);
  for (let offset = 0; offset < span; offset += 1) {
    const target = frames.length - span + offset;
    const lead = await keyedFrame(directory, clip.first - span + offset, spec);
    const current = frames[target];
    if (current !== undefined) {
      frames[target] = await blendFrames(current, lead, (offset + 1) / (span + 1));
    }
  }
};

export const sliceHeroVideo = async (
  video: string,
  spec: HeroVideoSpec,
): Promise<HeroVideoSheets> => {
  const directory = mkdtempSync(join(tmpdir(), 'hero-video-'));
  try {
    extractFrames(video, spec, directory);
    const frameWidth = Math.round(spec.crop.width * spec.scale);
    const frameHeight = Math.round(spec.crop.height * spec.scale);
    const sheets: Record<string, Buffer> = {};
    const animations: Record<
      string,
      SheetLayout & { readonly frameRate: number; readonly loop: boolean }
    > = {};
    for (const [name, clip] of Object.entries(spec.clips)) {
      const frames: Buffer[] = [];
      for (let index = clip.first; index <= clip.last; index += clip.step) {
        frames.push(await keyedFrame(directory, index, spec));
      }
      if (clip.loop) await closeLoop(frames, clip, directory, spec);
      const sheet = await packSheet(frames, frameWidth, frameHeight);
      sheets[name] = sheet.image;
      animations[name] = { ...sheet.layout, frameRate: clip.frameRate, loop: clip.loop };
      if (spec.legs?.clip === name) {
        sheets[spec.legs.name] = await extractLegs(sheet.image, sheet.layout, spec.legs.hip);
        animations[spec.legs.name] = animations[name];
      }
    }
    return {
      sheets,
      manifest: {
        anchorX: (spec.anchor.x - spec.crop.x) / spec.crop.width,
        anchorY: (spec.anchor.y - spec.crop.y) / spec.crop.height,
        hipY: spec.legs === undefined ? 1 : spec.legs.hip / frameHeight,
        animations,
      },
    };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
};
