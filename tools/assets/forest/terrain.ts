import { createSeededRandom } from '../random.ts';
import { element, group, linearGradient, path, rect, svgDocument } from '../svg.ts';
import type { ArtAsset } from './layout.ts';
import { LUSH_TONES, foliageGradients, leaf } from './lush.ts';

const TILE = 64;
const COLUMNS = 4;
const SOIL_TOP = 16;
const LOG_TOP = 14;
const LOG_BOTTOM = 48;
const OUTLINE = '#1a1008';
const MOSS = '#4c8a1e';
const MOSS_DARK = '#2c5a17';

export const TERRAIN_HANG_DEPTH = { solid: TILE, thin: LOG_BOTTOM } as const;

const fixed = (value: number): string => value.toFixed(1);

interface Sides {
  readonly left: boolean;
  readonly right: boolean;
  readonly top: boolean;
  readonly bottom: boolean;
}

const sidesFor = (column: number, row: number): Sides => ({
  left: column === 0 || column === 3,
  right: column === 2 || column === 3,
  top: row === 0 || row === 3,
  bottom: row === 2 || row === 3,
});

const wrapped = (x: number, reach: number): number[] => {
  const copies = [x];
  if (x - reach < 0) copies.push(x + TILE);
  if (x + reach > TILE) copies.push(x - TILE);
  return copies;
};

const BRICK_HEIGHT = 32;
const BRICK_WIDTH = 64;
export const CASTLE_STONES = ['#3a4645', '#344140', '#2f3b3b', '#3e4a47'] as const;

const soilDetails = (): string[] => {
  const random = createSeededRandom(404);
  const details: string[] = [rect(-4, -4, TILE + 8, TILE + 8, { fill: '#121a1a' })];
  for (let row = 0; row < TILE / BRICK_HEIGHT; row += 1) {
    const offset = row % 2 === 0 ? 0 : BRICK_WIDTH / 2;
    for (let column = -1; column <= TILE / BRICK_WIDTH; column += 1) {
      const x = column * BRICK_WIDTH + offset;
      const y = row * BRICK_HEIGHT;
      const fill = CASTLE_STONES[(row * 3 + column + 4) % CASTLE_STONES.length] ?? '#344140';
      details.push(
        rect(x + 2, y + 2, BRICK_WIDTH - 4, BRICK_HEIGHT - 4, { rx: 5, fill, stroke: '#0b1111', 'stroke-width': 1.6 }),
        path(`M${fixed(x + 7)} ${fixed(y + 5)} L${fixed(x + BRICK_WIDTH - 8)} ${fixed(y + 5)}`, {
          stroke: '#5a6a64',
          'stroke-width': 1.4,
          'stroke-linecap': 'round',
          opacity: 0.55,
        }),
      );
    }
  }
  for (let index = 0; index < 3; index += 1) {
    const x = random.between(6, TILE - 6);
    const y = random.between(BRICK_HEIGHT, TILE - 4);
    details.push(
      path(`M${fixed(x)} ${fixed(y)} l${fixed(random.between(-4, 4))} 4 l${fixed(random.between(-3, 3))} 4`, {
        fill: 'none',
        stroke: '#0b1111',
        'stroke-width': 1.2,
        opacity: 0.8,
      }),
    );
  }
  for (let index = 0; index < 3; index += 1) {
    const x = random.between(8, TILE - 8);
    const y = Math.floor(random.between(1, TILE / BRICK_HEIGHT)) * BRICK_HEIGHT + 1;
    details.push(
      element('ellipse', { cx: x, cy: y, rx: random.between(5, 9), ry: 2.6, fill: '#2f5a26', opacity: 0.9 }),
      element('ellipse', { cx: x - 1, cy: y - 0.8, rx: 3, ry: 1.2, fill: '#5d8f3a', opacity: 0.8 }),
    );
  }
  return details;
};

const grassFringe = (top: number, prefix: string): string[] => {
  const random = createSeededRandom(808);
  const blades: string[] = [];
  for (let index = 0; index < 17; index += 1) {
    const x = (index / 17) * TILE + random.between(-2, 2);
    const length = random.between(18, 26);
    const angle = random.between(-38, 38);
    const width = length * random.between(0.32, 0.45);
    for (const copy of wrapped(x, 8)) {
      blades.push(
        leaf(copy, top + SOIL_TOP + 8, length, width, angle, prefix, LUSH_TONES, index % 4 === 1, random.between(-3, 3)),
      );
    }
  }
  return blades;
};

const soilShape = (sides: Sides, top: number, bottom: number): string => {
  const radius = 14;
  const left = sides.left ? 3 : -2;
  const right = sides.right ? TILE - 3 : TILE + 2;
  const topLeft = sides.left && sides.top ? radius : 0;
  const topRight = sides.right && sides.top ? radius : 0;
  const bottomLeft = sides.left && sides.bottom ? radius : 0;
  const bottomRight = sides.right && sides.bottom ? radius : 0;
  return [
    `M${fixed(left + topLeft)} ${fixed(top)}`,
    `L${fixed(right - topRight)} ${fixed(top)}`,
    `Q${fixed(right)} ${fixed(top)} ${fixed(right)} ${fixed(top + topRight)}`,
    `L${fixed(right)} ${fixed(bottom - bottomRight)}`,
    `Q${fixed(right)} ${fixed(bottom)} ${fixed(right - bottomRight)} ${fixed(bottom)}`,
    `L${fixed(left + bottomLeft)} ${fixed(bottom)}`,
    `Q${fixed(left)} ${fixed(bottom)} ${fixed(left)} ${fixed(bottom - bottomLeft)}`,
    `L${fixed(left)} ${fixed(top + topLeft)}`,
    `Q${fixed(left)} ${fixed(top)} ${fixed(left + topLeft)} ${fixed(top)}`,
    'Z',
  ].join(' ');
};

const solidTile = (sides: Sides, clipId: string): string[] => {
  const top = sides.top ? SOIL_TOP : -2;
  const bottom = sides.bottom ? TILE - 4 : TILE + 2;
  const shape = soilShape(sides, top, bottom);
  const parts: string[] = [
    group({ 'clip-path': `url(#${clipId})` }, soilDetails()),
    path(shape, { fill: 'none', stroke: OUTLINE, 'stroke-width': 3 }),
  ];
  if (sides.top) {
    parts.push(
      path(`M${sides.left ? 6 : -2} ${SOIL_TOP + 7} Q32 ${SOIL_TOP + 12} ${sides.right ? TILE - 6 : TILE + 2} ${SOIL_TOP + 7}`, {
        fill: 'none',
        stroke: MOSS_DARK,
        'stroke-width': 7,
        'stroke-linecap': 'round',
      }),
      path(`M${sides.left ? 4 : -2} ${SOIL_TOP + 2} L${sides.right ? TILE - 4 : TILE + 2} ${SOIL_TOP + 2}`, {
        fill: 'none',
        stroke: MOSS,
        'stroke-width': 9,
        'stroke-linecap': 'round',
      }),
      group({ 'clip-path': `url(#${clipId}-fringe)` }, grassFringe(0, 'terrain')),
    );
  }
  if (sides.bottom) {
    const random = createSeededRandom(sides.left ? 21 : sides.right ? 22 : 23);
    for (let index = 0; index < 3; index += 1) {
      const x = 12 + index * 20 + random.between(-4, 4);
      parts.push(
        path(`M${fixed(x)} ${TILE - 6} q${fixed(random.between(-3, 3))} 4 ${fixed(random.between(-2, 2))} 5`, {
          fill: 'none',
          stroke: '#3d6b2a',
          'stroke-width': 2.5,
          'stroke-linecap': 'round',
        }),
      );
    }
  }
  return parts;
};

const logTile = (sides: Sides, clipId: string): string[] => {
  const left = sides.left ? 11 : -2;
  const right = sides.right ? TILE - 11 : TILE + 2;
  const parts: string[] = [
    path(`M${left} ${LOG_TOP} L${right} ${LOG_TOP} L${right} ${LOG_BOTTOM} L${left} ${LOG_BOTTOM} Z`, {
      fill: 'url(#terrain-log)',
      stroke: OUTLINE,
      'stroke-width': 3,
    }),
    path(`M${left} ${LOG_TOP + 13} L${right} ${LOG_TOP + 15}`, { stroke: OUTLINE, 'stroke-width': 1.5, opacity: 0.45 }),
    path(`M${left} ${LOG_TOP + 24} L${right} ${LOG_TOP + 23}`, { stroke: OUTLINE, 'stroke-width': 1.5, opacity: 0.35 }),
  ];
  for (const [open, x, direction] of [
    [sides.left, left, 1],
    [sides.right, right, -1],
  ] as const) {
    if (!open) continue;
    const middle = (LOG_TOP + LOG_BOTTOM) / 2;
    parts.push(
      element('ellipse', { cx: x, cy: middle, rx: 8, ry: (LOG_BOTTOM - LOG_TOP) / 2, fill: '#b8925a', stroke: OUTLINE, 'stroke-width': 3 }),
      path(`M${x} ${middle} m-5 0 a5 5 0 1 0 10 0 a3 3 0 1 0 -6 0`, {
        fill: 'none',
        stroke: '#7a5a2e',
        'stroke-width': 1.6,
        transform: direction < 0 ? `rotate(180 ${x} ${middle})` : '',
      }),
    );
  }
  parts.push(
    path(`M${left + 4} ${LOG_TOP + 2} L${right - 4} ${LOG_TOP + 2}`, { stroke: MOSS, 'stroke-width': 7, 'stroke-linecap': 'round' }),
    group({ 'clip-path': `url(#${clipId}-fringe)` }, grassFringe(LOG_TOP - SOIL_TOP, 'terrain')),
  );
  return parts;
};

export const renderTerrain = (): ArtAsset => {
  const tiles: string[] = [];
  const definitions: string[] = [
    ...foliageGradients('terrain', LUSH_TONES),
    linearGradient('terrain-log', [
      { offset: 0, color: '#9c7a3e' },
      { offset: 0.5, color: '#6b4c22' },
      { offset: 1, color: '#3c2a12' },
    ]),
  ];
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const sides = sidesFor(column, row);
      const clipId = `terrain-clip-${String(row)}-${String(column)}`;
      const top = sides.top ? SOIL_TOP : -2;
      const bottom = sides.bottom ? TILE - 4 : TILE + 2;
      const inset = row === 3 ? 14 : 4;
      const fringeLeft = sides.left ? inset : -8;
      const fringeRight = sides.right ? TILE - inset : TILE + 8;
      definitions.push(
        element('clipPath', { id: clipId }, [path(soilShape(sides, top, bottom), {})]),
        element('clipPath', { id: `${clipId}-fringe` }, [rect(fringeLeft, -8, fringeRight - fringeLeft, 48, {})]),
      );
      tiles.push(
        element('svg', { x: column * TILE, y: row * TILE, width: TILE, height: TILE, viewBox: `0 0 ${String(TILE)} ${String(TILE)}`, overflow: 'hidden' }, row === 3 ? logTile(sides, clipId) : solidTile(sides, clipId)),
      );
    }
  }
  return {
    name: 'terrain',
    width: TILE * COLUMNS,
    height: TILE * 4,
    svg: svgDocument(TILE * COLUMNS, TILE * 4, definitions, tiles),
  };
};
