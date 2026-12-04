import sharp from 'sharp';
import type { SheetLayout } from './images.ts';

const SOLID = 24;
const MIN_SHARE = 0.2;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const keepLegs = (
  pixels: Buffer,
  stride: number,
  origin: { readonly x: number; readonly y: number },
  layout: SheetLayout,
  hip: number,
): void => {
  const { frameWidth: width, frameHeight: height } = layout;
  const alphaAt = (x: number, y: number): number =>
    (y + origin.y) * stride + (x + origin.x) * 4 + 3;
  const labels = new Int32Array(width * height).fill(-1);
  const sizes: number[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (y < hip) {
        pixels[alphaAt(x, y)] = 0;
        continue;
      }
      if (labels[y * width + x] !== -1 || (pixels[alphaAt(x, y)] ?? 0) < SOLID) continue;
      const id = sizes.length;
      const stack = [y * width + x];
      labels[y * width + x] = id;
      let count = 0;
      for (let cell = stack.pop(); cell !== undefined; cell = stack.pop()) {
        count += 1;
        const cellX = cell % width;
        const cellY = (cell - cellX) / width;
        for (const [stepX, stepY] of NEIGHBOURS) {
          const nextX = cellX + stepX;
          const nextY = cellY + stepY;
          if (nextX < 0 || nextX >= width || nextY < hip || nextY >= height) continue;
          const index = nextY * width + nextX;
          if (labels[index] === -1 && (pixels[alphaAt(nextX, nextY)] ?? 0) >= SOLID) {
            labels[index] = id;
            stack.push(index);
          }
        }
      }
      sizes.push(count);
    }
  }
  const largest = Math.max(0, ...sizes);
  for (let y = hip; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const label = labels[y * width + x] ?? -1;
      if (label === -1 || (sizes[label] ?? 0) < largest * MIN_SHARE) pixels[alphaAt(x, y)] = 0;
    }
  }
};

export const extractLegs = async (
  sheet: Buffer,
  layout: SheetLayout,
  hip: number,
): Promise<Buffer> => {
  const { data, info } = await sharp(sheet)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const stride = info.width * 4;
  for (let frame = 0; frame < layout.frameCount; frame += 1) {
    const origin = {
      x: (frame % layout.columns) * layout.frameWidth,
      y: Math.floor(frame / layout.columns) * layout.frameHeight,
    };
    keepLegs(data, stride, origin, layout, hip);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
};
