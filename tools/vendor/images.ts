import sharp from 'sharp';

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
