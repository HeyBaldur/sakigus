import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { renderForest } from '../../tools/assets/forest/index.ts';
import type { ForestPalette } from '../../tools/assets/forest/layout.ts';

type Edge = 'top' | 'right' | 'bottom' | 'left';

const FULL_FRAME = new Set([
  'terrain',
  'sky',
  'mountains',
  'farForest',
  'midForest',
  'nearForest',
  'rays',
  'vignette',
  'fog',
  'glow',
  'runeBlock',
  'spentBlock',
  'crackedBlock',
]);

const OPEN_EDGES: Readonly<Record<string, readonly Edge[]>> = {
  bushWide: ['bottom'],
  bushTall: ['bottom'],
  bushSmall: ['bottom'],
  frondA: ['top'],
  frondB: ['top'],
  vineLeafy: ['top'],
  tuftGrass: ['bottom'],
  tuftFern: ['bottom'],
  tuftBloom: ['bottom'],
  totem: ['bottom'],
  totemLit: ['bottom'],
  portal: ['bottom'],
};

const ALPHA_LIMIT = 24;

const touchedEdges = async (svg: string): Promise<Edge[]> => {
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const alphaAt = (x: number, y: number): number => data[(y * info.width + x) * 4 + 3] ?? 0;
  const edges: Edge[] = [];
  const row = (y: number): boolean =>
    Array.from({ length: info.width }, (_, x) => alphaAt(x, y)).some((a) => a > ALPHA_LIMIT);
  const column = (x: number): boolean =>
    Array.from({ length: info.height }, (_, y) => alphaAt(x, y)).some((a) => a > ALPHA_LIMIT);
  if (row(0)) edges.push('top');
  if (column(info.width - 1)) edges.push('right');
  if (row(info.height - 1)) edges.push('bottom');
  if (column(0)) edges.push('left');
  return edges;
};

const palette = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '..', '..', 'content', 'art', 'palettes.json'), 'utf8'),
) as { readonly areas: Readonly<Record<string, ForestPalette>> };

describe('generated scenery art', () => {
  const forest = palette.areas['world1'];
  if (forest === undefined) throw new Error('World 1 palette is missing');
  const sprites = renderForest(forest).assets.filter((asset) => !FULL_FRAME.has(asset.name));

  it.each(sprites.map((asset) => [asset.name, asset] as const))(
    '%s is drawn whole, never cut by its canvas',
    async (name, asset) => {
      const open = OPEN_EDGES[name] ?? [];
      const clipped = (await touchedEdges(asset.svg)).filter((edge) => !open.includes(edge));
      expect(clipped).toEqual([]);
    },
  );
});
