import sharp from 'sharp';

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const ALPHA_THRESHOLD = 24;

export const alphaBox = async (image: Buffer): Promise<Box | null> => {
  const { data, info } = await sharp(image)
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  let minX = info.width;
  let minY = info.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if ((data[y * info.width + x] ?? 0) <= ALPHA_THRESHOLD) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return maxX < 0
    ? null
    : { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
};

export const unionBox = (boxes: readonly (Box | null)[]): Box => {
  const present = boxes.filter((box): box is Box => box !== null);
  const left = Math.min(...present.map((box) => box.left));
  const top = Math.min(...present.map((box) => box.top));
  const right = Math.max(...present.map((box) => box.left + box.width));
  const bottom = Math.max(...present.map((box) => box.top + box.height));
  return { left, top, width: right - left, height: bottom - top };
};

export const cropAndScale = async (
  image: Buffer,
  box: Box,
  width: number,
  height: number,
): Promise<Buffer> =>
  sharp(image)
    .extract(box)
    .resize(width, height, { fit: 'fill', kernel: 'lanczos3' })
    .png()
    .toBuffer();

export interface SheetLayout {
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly frameCount: number;
  readonly columns: number;
}

export const packSheet = async (
  frames: readonly Buffer[],
  frameWidth: number,
  frameHeight: number,
): Promise<{ readonly image: Buffer; readonly layout: SheetLayout }> => {
  const columns = Math.min(frames.length, Math.max(1, Math.floor(2048 / frameWidth)));
  const rows = Math.ceil(frames.length / columns);
  const image = await sharp({
    create: {
      width: columns * frameWidth,
      height: rows * frameHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      frames.map((input, index) => ({
        input,
        left: (index % columns) * frameWidth,
        top: Math.floor(index / columns) * frameHeight,
      })),
    )
    .png({ compressionLevel: 9 })
    .toBuffer();
  return { image, layout: { frameWidth, frameHeight, frameCount: frames.length, columns } };
};
