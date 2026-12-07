import { darken, lighten, mix } from '../color.ts';
import { createSeededRandom } from '../random.ts';
import { circle, element, ellipse, glowFilter, group, linearGradient, path, radialGradient, rect, svgDocument } from '../svg.ts';
import { LUSH_TONES, foliageGradients, leaf } from './lush.ts';
import { CASTLE_STONES } from './terrain.ts';
import type { ArtAsset, ForestPalette } from './layout.ts';

const OUTLINE = '#040807';
const GEM_COLOR = '#5CF2CF';
const GOLD = '#FFC94A';
const POTION_COLOR = '#FF4F7E';
const STONE = '#26323A';

const asset = (name: string, width: number, height: number, definitions: readonly string[], body: readonly string[]): ArtAsset => ({
  name,
  width,
  height,
  svg: svgDocument(width, height, definitions, body),
});

const mossTufts = (_palette: ForestPalette, width: number, top: number, seed: number): string => {
  const random = createSeededRandom(seed);
  const blades: string[] = [];
  for (let x = 3; x < width - 3; x += random.between(3, 5)) {
    const length = random.between(8, 14);
    const half = length * random.between(0.16, 0.22);
    const tilt = random.between(-4, 4);
    blades.push(
      path(`M${x - half} ${top + 6} Q${x - half} ${top + 6 - length * 0.6} ${x + tilt} ${top + 6 - length} Q${x + half} ${top + 6 - length * 0.6} ${x + half} ${top + 6} Z`, {
        fill: random.chance(0.3) ? LUSH_TONES.light : LUSH_TONES.base,
        stroke: LUSH_TONES.outline,
        'stroke-width': 1.2,
        'stroke-linejoin': 'round',
      }),
    );
  }
  return group({}, [path(`M3 ${top + 5} L${width - 3} ${top + 5}`, { stroke: LUSH_TONES.dark, 'stroke-width': 4, 'stroke-linecap': 'round' }), ...blades]);
};

export const renderGem = (): ArtAsset => {
  const light = lighten(GEM_COLOR, 0.55);
  const dark = darken(GEM_COLOR, 0.45);
  return asset('gem', 48, 56, [], [
    path('M24 4 L42 18 L38 42 L24 52 L10 42 L6 18 Z', { fill: GEM_COLOR, stroke: OUTLINE, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    path('M24 4 L42 18 L24 22 Z', { fill: light }),
    path('M24 4 L6 18 L24 22 Z', { fill: lighten(GEM_COLOR, 0.3) }),
    path('M6 18 L24 22 L10 42 Z', { fill: mix(GEM_COLOR, dark, 0.3) }),
    path('M42 18 L24 22 L38 42 Z', { fill: dark }),
    path('M10 42 L24 22 L38 42 L24 52 Z', { fill: mix(GEM_COLOR, dark, 0.55) }),
    path('M14 17 L22 11', { stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.9 }),
  ]);
};

const stoneBlock = (id: string, inner: readonly string[]): readonly string[] => [
  rect(2, 2, 60, 60, { rx: 9, fill: `url(#${id})`, stroke: OUTLINE, 'stroke-width': 3 }),
  rect(8, 8, 48, 48, { rx: 6, fill: 'none', stroke: lighten(STONE, 0.18), 'stroke-width': 2, opacity: 0.7 }),
  group({ transform: 'translate(0 -2)' }, inner),
];

const stoneGradient = (id: string, base: string): string =>
  linearGradient(id, [
    { offset: 0, color: lighten(base, 0.12) },
    { offset: 1, color: darken(base, 0.35) },
  ]);

export const renderRuneBlock = (): ArtAsset =>
  asset('runeBlock', 64, 64, [stoneGradient('rune-stone', STONE), glowFilter('rune-glow', 2.5)], stoneBlock('rune-stone', [
    circle(32, 34, 15, { fill: darken(STONE, 0.5), stroke: OUTLINE, 'stroke-width': 2 }),
    group({ filter: 'url(#rune-glow)' }, [
      path('M32 22 L36 31 L45 34 L36 37 L32 46 L28 37 L19 34 L28 31 Z', { fill: GOLD }),
      circle(32, 34, 3, { fill: '#ffffff' }),
    ]),
  ]));

export const renderSpentBlock = (): ArtAsset =>
  asset('spentBlock', 64, 64, [stoneGradient('spent-stone', darken(STONE, 0.2))], stoneBlock('spent-stone', [
    circle(32, 34, 15, { fill: darken(STONE, 0.6), stroke: OUTLINE, 'stroke-width': 2 }),
    path('M32 22 L36 31 L45 34 L36 37 L32 46 L28 37 L19 34 L28 31 Z', { fill: darken(STONE, 0.25) }),
  ]));

export const renderCrackedBlock = (): ArtAsset => {
  const brick = mix(STONE, '#5a4a3a', 0.45);
  const bricks = [
    rect(4, 8, 27, 24, { rx: 4, fill: 'url(#brick)', stroke: OUTLINE, 'stroke-width': 2.5 }),
    rect(33, 8, 27, 24, { rx: 4, fill: 'url(#brick)', stroke: OUTLINE, 'stroke-width': 2.5 }),
    rect(4, 34, 16, 26, { rx: 4, fill: 'url(#brick)', stroke: OUTLINE, 'stroke-width': 2.5 }),
    rect(22, 34, 22, 26, { rx: 4, fill: 'url(#brick)', stroke: OUTLINE, 'stroke-width': 2.5 }),
    rect(46, 34, 14, 26, { rx: 4, fill: 'url(#brick)', stroke: OUTLINE, 'stroke-width': 2.5 }),
    path('M14 14 L18 22 L15 28 M42 12 L46 20 M30 40 L34 48 L31 56', { stroke: OUTLINE, 'stroke-width': 2, fill: 'none' }),
  ];
  return asset('crackedBlock', 64, 64, [stoneGradient('brick', brick)], [
    rect(2, 2, 60, 60, { rx: 7, fill: darken(brick, 0.6), stroke: OUTLINE, 'stroke-width': 3 }),
    group({ transform: 'translate(0 -4)' }, bricks),
  ]);
};

export const renderBlockShard = (): ArtAsset =>
  asset('shard', 20, 20, [], [
    path('M2 6 L12 2 L18 10 L10 18 L3 14 Z', { fill: mix(STONE, '#5a4a3a', 0.45), stroke: OUTLINE, 'stroke-width': 2 }),
  ]);

export const renderPotion = (): ArtAsset =>
  asset('potion', 48, 60, [
    radialGradient('potion-liquid', [
      { offset: 0, color: lighten(POTION_COLOR, 0.35) },
      { offset: 1, color: darken(POTION_COLOR, 0.35) },
    ]),
  ], [
    rect(17, 4, 14, 9, { rx: 3, fill: '#9b6b43', stroke: OUTLINE, 'stroke-width': 2.5 }),
    rect(19, 12, 10, 10, { fill: '#cfe9ef', opacity: 0.7, stroke: OUTLINE, 'stroke-width': 2.5 }),
    circle(24, 38, 19, { fill: '#cfe9ef', opacity: 0.35, stroke: OUTLINE, 'stroke-width': 3 }),
    path('M7.5 40 A16.5 16.5 0 0 0 40.5 40 Q24 32 7.5 40 Z', { fill: 'url(#potion-liquid)' }),
    circle(18, 46, 2.5, { fill: '#ffffff', opacity: 0.8 }),
    circle(28, 44, 1.6, { fill: '#ffffff', opacity: 0.7 }),
    path('M14 28 Q17 23 22 22', { stroke: '#ffffff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 }),
  ]);

const totem = (palette: ForestPalette, active: boolean): readonly string[] => {
  const runeColor = active ? palette.glow : darken(palette.glow, 0.65);
  return [
    ellipse(32, 122, 26, 5, { fill: OUTLINE, opacity: 0.6 }),
    path('M14 122 L18 30 Q32 10 46 30 L50 122 Z', { fill: 'url(#totem-stone)', stroke: OUTLINE, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    path('M22 40 Q32 28 42 40', { stroke: lighten(STONE, 0.2), 'stroke-width': 2, fill: 'none' }),
    group(active ? { filter: 'url(#totem-glow)' } : {}, [
      path('M32 48 L40 62 L32 76 L24 62 Z', { fill: runeColor, stroke: OUTLINE, 'stroke-width': 2 }),
      path('M32 84 L32 104 M24 94 L40 94', { stroke: runeColor, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    ]),
    mossTufts(palette, 40, 112, 21).replace('<g ', '<g transform="translate(12 0)" '),
  ];
};

export const renderTotem = (palette: ForestPalette, active: boolean): ArtAsset =>
  asset(active ? 'totemActive' : 'totem', 64, 128, [stoneGradient('totem-stone', STONE), glowFilter('totem-glow', 3)], totem(palette, active));

const GATE_WIDTH = 288;
const GATE_HEIGHT = 352;
const ARCH_X = 144;
const ARCH_RADIUS = 50;
const ARCH_SPRING = 184;
const ARCH_FLOOR = 334;
const MORTAR = '#0b1111';

interface Block {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const blockRect = (block: Block, attributes: Record<string, string | number>): string =>
  rect(block.x, block.y, block.width, block.height, attributes);

const brickFill = (clipId: string, area: Block, seed: number): string => {
  const random = createSeededRandom(seed);
  const bricks: string[] = [rect(area.x - 4, area.y - 4, area.width + 8, area.height + 8, { fill: '#121a1a' })];
  const brickWidth = 34;
  const brickHeight = 18;
  for (let row = 0; area.y + row * brickHeight < area.y + area.height; row += 1) {
    const offset = row % 2 === 0 ? 0 : brickWidth / 2;
    for (let x = area.x - brickWidth + offset; x < area.x + area.width; x += brickWidth) {
      const y = area.y + row * brickHeight;
      const fill = CASTLE_STONES[Math.floor(random.between(0, CASTLE_STONES.length)) % CASTLE_STONES.length] ?? '#344140';
      bricks.push(
        rect(x + 1.5, y + 1.5, brickWidth - 3, brickHeight - 3, { rx: 4, fill, stroke: MORTAR, 'stroke-width': 1.4 }),
        path(`M${(x + 6).toFixed(1)} ${(y + 4.5).toFixed(1)} L${(x + brickWidth - 7).toFixed(1)} ${(y + 4.5).toFixed(1)}`, {
          stroke: '#5a6a64',
          'stroke-width': 1.3,
          'stroke-linecap': 'round',
          opacity: 0.5,
        }),
      );
    }
  }
  return group({ 'clip-path': `url(#${clipId})` }, bricks);
};

const mossCap = (x: number, y: number, width: number, seed: number): string[] => {
  const random = createSeededRandom(seed);
  const parts: string[] = [
    path(`M${x + 2} ${y + 3} Q${x + width / 2} ${y + 9} ${x + width - 2} ${y + 3}`, {
      fill: 'none',
      stroke: '#2c5a17',
      'stroke-width': 7,
      'stroke-linecap': 'round',
    }),
    path(`M${x + 2} ${y + 1} L${x + width - 2} ${y + 1}`, { stroke: '#4c8a1e', 'stroke-width': 7, 'stroke-linecap': 'round' }),
  ];
  for (let blade = x + 4; blade < x + width - 3; blade += random.between(5, 8)) {
    parts.push(leaf(blade, y + 3, random.between(9, 15), random.between(4, 6), random.between(-35, 35), 'gate', LUSH_TONES, random.chance(0.3), random.between(-2, 2)));
  }
  return parts;
};

const hangingLeaves = (x: number, y: number, width: number, seed: number, reach: number): string[] => {
  const random = createSeededRandom(seed);
  const parts: string[] = [];
  for (let at = x + 4; at < x + width - 4; at += random.between(6, 11)) {
    const length = random.between(12, reach);
    parts.push(leaf(at, y + 2, length, length * random.between(0.4, 0.55), 180 + random.between(-22, 22), 'gate', LUSH_TONES, random.chance(0.35), random.between(-3, 3)));
  }
  return parts;
};

const vine = (x: number, top: number, length: number, seed: number): string[] => {
  const random = createSeededRandom(seed);
  const sway = random.between(-10, 10);
  const parts: string[] = [
    path(`M${x} ${top} Q${(x + sway).toFixed(1)} ${(top + length / 2).toFixed(1)} ${(x - sway / 2).toFixed(1)} ${top + length}`, {
      fill: 'none',
      stroke: '#2f3f22',
      'stroke-width': 3,
      'stroke-linecap': 'round',
    }),
  ];
  for (let step = 10; step < length; step += random.between(11, 16)) {
    const ratio = step / length;
    const along = x + sway * Math.sin(ratio * Math.PI) * 0.5;
    const side = step % 2 === 0 ? 1 : -1;
    parts.push(leaf(along, top + step, random.between(12, 17), random.between(7, 9), 180 + side * random.between(35, 60), 'gate', LUSH_TONES, random.chance(0.3), side * 2));
  }
  return parts;
};

export const renderGate = (palette: ForestPalette): ArtAsset => {
  const towers: readonly Block[] = [
    { x: 16, y: 72, width: 70, height: ARCH_FLOOR - 72 },
    { x: 202, y: 72, width: 70, height: ARCH_FLOOR - 72 },
  ];
  const towerMerlons: Block[] = towers.flatMap((tower) =>
    [0, 1, 2].map((index) => ({ x: tower.x + index * 26 + 1, y: 50, width: 18, height: 26 })),
  );
  const wall: Block = { x: 80, y: 104, width: 128, height: ARCH_FLOOR - 104 };
  const wallMerlons: Block[] = [0, 1, 2].map((index) => ({ x: 92 + index * 40, y: 84, width: 24, height: 24 }));
  const archPath = `M${ARCH_X - ARCH_RADIUS} ${ARCH_FLOOR} L${ARCH_X - ARCH_RADIUS} ${ARCH_SPRING} A${ARCH_RADIUS} ${ARCH_RADIUS} 0 0 1 ${ARCH_X + ARCH_RADIUS} ${ARCH_SPRING} L${ARCH_X + ARCH_RADIUS} ${ARCH_FLOOR} Z`;
  const voussoirs = Array.from({ length: 9 }, (_, index) => {
    const angle = Math.PI + (index / 8) * Math.PI;
    const inner = ARCH_RADIUS + 1;
    const outer = ARCH_RADIUS + 17;
    const spread = Math.PI / 17;
    const point = (radius: number, theta: number): string =>
      `${(ARCH_X + Math.cos(theta) * radius).toFixed(1)} ${(ARCH_SPRING + Math.sin(theta) * radius).toFixed(1)}`;
    return path(
      `M${point(inner, angle - spread)} L${point(outer, angle - spread)} L${point(outer, angle + spread)} L${point(inner, angle + spread)} Z`,
      { fill: lighten(CASTLE_STONES[index % 2 === 0 ? 0 : 3], index === 4 ? 0.3 : 0.16), stroke: OUTLINE, 'stroke-width': 2.2, 'stroke-linejoin': 'round' },
    );
  });
  const silhouette = (blocks: readonly Block[]): string[] => blocks.map((block) => blockRect(block, { rx: 4 }));
  const outline = (blocks: readonly Block[]): string[] =>
    blocks.map((block) => blockRect(block, { rx: 4, fill: 'none', stroke: OUTLINE, 'stroke-width': 3 }));
  const towerArea: Block = { x: 16, y: 50, width: 256, height: ARCH_FLOOR - 50 };
  const slits = towers.map((tower) =>
    group({ filter: 'url(#gate-glow)' }, [
      rect(tower.x + 27, 132, 16, 46, { rx: 8, fill: darken(palette.glow, 0.15), stroke: OUTLINE, 'stroke-width': 2.5 }),
      rect(tower.x + 31, 140, 8, 30, { rx: 4, fill: lighten(palette.glow, 0.35) }),
    ]),
  );
  const tufts = mossTufts(palette, GATE_WIDTH - 16, ARCH_FLOOR - 8, 31).replace('<g ', '<g transform="translate(8 0)" ');
  return asset('gate', GATE_WIDTH, GATE_HEIGHT, [
    ...foliageGradients('gate', LUSH_TONES),
    glowFilter('gate-glow', 3),
    radialGradient('gate-dark', [
      { offset: 0, color: '#0d2a26', opacity: 1 },
      { offset: 1, color: '#020606', opacity: 1 },
    ]),
    element('clipPath', { id: 'gate-wall' }, [...silhouette([wall, ...wallMerlons])]),
    element('clipPath', { id: 'gate-towers' }, [...silhouette([...towers, ...towerMerlons])]),
  ], [
    brickFill('gate-wall', { x: 80, y: 84, width: 128, height: ARCH_FLOOR - 84 }, 61),
    ...outline([wall, ...wallMerlons]),
    path(archPath, { fill: 'url(#gate-dark)', stroke: OUTLINE, 'stroke-width': 3 }),
    ...voussoirs,
    brickFill('gate-towers', towerArea, 67),
    ...outline([...towers, ...towerMerlons]),
    ...slits,
    ...towers.flatMap((tower, index) => [
      rect(tower.x - 4, tower.y - 2, tower.width + 8, 10, { rx: 4, fill: CASTLE_STONES[2], stroke: OUTLINE, 'stroke-width': 2.5 }),
      ...mossCap(tower.x - 2, tower.y - 4, tower.width + 4, 70 + index),
      ...hangingLeaves(tower.x, tower.y + 6, tower.width, 80 + index, 24),
      ...vine(tower.x + (index === 0 ? 12 : tower.width - 12), tower.y + 8, 150 + index * 30, 90 + index),
    ]),
    ...towerMerlons.flatMap((merlon, index) => mossCap(merlon.x, merlon.y - 2, merlon.width, 100 + index)),
    ...wallMerlons.flatMap((merlon, index) => mossCap(merlon.x, merlon.y - 2, merlon.width, 120 + index)),
    ...hangingLeaves(84, 106, 120, 130, 20),
    ...hangingLeaves(ARCH_X - 64, ARCH_SPRING - ARCH_RADIUS - 4, 36, 140, 16),
    ...hangingLeaves(ARCH_X + 28, ARCH_SPRING - ARCH_RADIUS - 4, 36, 141, 16),
    group({ filter: 'url(#gate-glow)' }, [
      path(`M${String(ARCH_X)} ${String(ARCH_SPRING - ARCH_RADIUS - 16)} l7 10 l-7 10 l-7 -10 Z`, { fill: palette.glow, stroke: OUTLINE, 'stroke-width': 1.5 }),
    ]),
    rect(6, ARCH_FLOOR - 4, GATE_WIDTH - 12, GATE_HEIGHT - ARCH_FLOOR + 8, { rx: 5, fill: darken(CASTLE_STONES[1], 0.15), stroke: OUTLINE, 'stroke-width': 3 }),
    ...Array.from({ length: 7 }, (_, index) =>
      path(`M${String(22 + (index + 1) * 34)} ${String(ARCH_FLOOR - 2)} L${String(22 + (index + 1) * 34)} ${String(GATE_HEIGHT)}`, { stroke: MORTAR, 'stroke-width': 2 }),
    ),
    tufts,
  ]);
};

export const renderPortalCore = (palette: ForestPalette): ArtAsset => {
  const swirl = Array.from({ length: 4 }, (_, index) => {
    const rotation = index * 90;
    return path('M50 70 C50 40 80 40 82 66 C84 92 54 100 40 84', {
      stroke: '#ffffff',
      'stroke-width': 4,
      fill: 'none',
      opacity: 0.55,
      'stroke-linecap': 'round',
      transform: `rotate(${String(rotation)} 50 70)`,
    });
  });
  return asset('portalCore', 100, 140, [
    radialGradient('portal-core', [
      { offset: 0, color: '#ffffff', opacity: 1 },
      { offset: 0.3, color: lighten(palette.glow, 0.2), opacity: 0.95 },
      { offset: 0.75, color: '#4FD3C4', opacity: 0.7 },
      { offset: 1, color: '#2B5FA8', opacity: 0 },
    ]),
  ], [ellipse(50, 70, 50, 70, { fill: 'url(#portal-core)' }), group({}, swirl)]);
};

export const renderRelic = (): ArtAsset =>
  asset('relic', 48, 52, [glowFilter('relic-glow', 2)], [
    path('M16 6 Q24 0 32 6', { stroke: GOLD, 'stroke-width': 3, fill: 'none' }),
    circle(24, 28, 19, { fill: GOLD, stroke: OUTLINE, 'stroke-width': 3 }),
    circle(24, 28, 13, { fill: darken(GOLD, 0.35), stroke: OUTLINE, 'stroke-width': 2 }),
    group({ filter: 'url(#relic-glow)' }, [path('M24 18 L31 28 L24 38 L17 28 Z', { fill: GEM_COLOR, stroke: OUTLINE, 'stroke-width': 2 })]),
    path('M12 20 Q15 13 21 11', { stroke: '#ffffff', 'stroke-width': 2.5, fill: 'none', opacity: 0.8, 'stroke-linecap': 'round' }),
  ]);

const SPARK = '#B98BFF';

export const renderSparkOrb = (): ArtAsset =>
  asset('sparkOrb', 56, 56, [
    radialGradient('spark-core', [
      { offset: 0, color: '#ffffff' },
      { offset: 0.35, color: lighten(SPARK, 0.35) },
      { offset: 1, color: darken(SPARK, 0.35) },
    ]),
    glowFilter('spark-glow', 2.5),
  ], [
    circle(28, 28, 20, { fill: 'url(#spark-core)', stroke: OUTLINE, 'stroke-width': 3 }),
    group({ filter: 'url(#spark-glow)' }, [
      path('M28 13 L31.5 24.5 L43 28 L31.5 31.5 L28 43 L24.5 31.5 L13 28 L24.5 24.5 Z', { fill: '#ffffff' }),
    ]),
    path('M16 20 Q19 14 25 12', { stroke: '#ffffff', 'stroke-width': 3, fill: 'none', opacity: 0.8, 'stroke-linecap': 'round' }),
  ]);

export const renderBolt = (): ArtAsset =>
  asset('bolt', 32, 32, [
    radialGradient('bolt-core', [
      { offset: 0, color: '#ffffff', opacity: 1 },
      { offset: 0.45, color: lighten(SPARK, 0.4), opacity: 1 },
      { offset: 1, color: SPARK, opacity: 0 },
    ]),
  ], [circle(16, 16, 15, { fill: 'url(#bolt-core)' }), circle(16, 16, 6, { fill: '#ffffff' })]);

export const renderHeart = (): ArtAsset =>
  asset('heart', 48, 44, [], [
    path('M24 40 C4 26 2 14 8 8 C14 2 22 5 24 12 C26 5 34 2 40 8 C46 14 44 26 24 40 Z', {
      fill: POTION_COLOR,
      stroke: OUTLINE,
      'stroke-width': 3,
      'stroke-linejoin': 'round',
    }),
    path('M12 12 Q15 9 19 11', { stroke: '#ffffff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
  ]);
