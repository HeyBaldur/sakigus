import { mix } from '../color.ts';
import { createSeededRandom } from '../random.ts';
import { blurFilter, circle, ellipse, group, linearGradient, path, radialGradient, rect, svgDocument } from '../svg.ts';
import { SCENE_HEIGHT, SCENE_WIDTH, periodicHeight, ridgePath, wrappedCopies, type ArtAsset } from './layout.ts';
import { LUSH_TONES, bush, bushRow, foliageGradients, hangingFronds, hazeTones, leaf, spiralPath, twistedTree } from './lush.ts';

const HAZE = '#2c6460';
const DEEP_HAZE = '#163c3c';
const SHADOW = '#071612';
const SPORE = '#c8ff9a';
const SUN = '#e8f5b0';

const groundShade = (): string =>
  linearGradient('ground-shade', [
    { offset: 0, color: '#020604', opacity: 0 },
    { offset: 0.6, color: '#020604', opacity: 0.75 },
    { offset: 1, color: '#020604', opacity: 1 },
  ]);

export const renderLushSky = (): ArtAsset => {
  const random = createSeededRandom(11);
  const blobs = Array.from({ length: 26 }, (_, index) => {
    const x = (index / 26) * SCENE_WIDTH + random.between(-20, 20);
    const radius = random.between(70, 130);
    return wrappedCopies(x, radius).map((copy) =>
      circle(copy, random.between(-20, 90), radius, { fill: mix(DEEP_HAZE, HAZE, 0.45) }),
    );
  }).flat();
  return {
    name: 'sky',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    svg: svgDocument(
      SCENE_WIDTH,
      SCENE_HEIGHT,
      [
        linearGradient('sky-gradient', [
          { offset: 0, color: '#06141a' },
          { offset: 0.5, color: '#1a4844' },
          { offset: 1, color: HAZE },
        ]),
        radialGradient('sun-bloom', [
          { offset: 0, color: SUN, opacity: 0.55 },
          { offset: 0.35, color: SUN, opacity: 0.2 },
          { offset: 1, color: SUN, opacity: 0 },
        ]),
        blurFilter('sky-soft', 18),
      ],
      [
        rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT, { fill: 'url(#sky-gradient)' }),
        ellipse(860, 230, 620, 420, { fill: 'url(#sun-bloom)' }),
        group({ filter: 'url(#sky-soft)', opacity: 0.8 }, blobs),
      ],
    ),
  };
};

export const renderLushDistance = (): ArtAsset => {
  const random = createSeededRandom(19);
  const color = mix(DEEP_HAZE, HAZE, 0.55);
  const shapes: string[] = [];
  for (let index = 0; index < 18; index += 1) {
    const x = (index / 18) * SCENE_WIDTH + random.between(-25, 25);
    const width = random.between(16, 30);
    const lean = random.between(-40, 40);
    for (const copy of wrappedCopies(x, 120)) {
      shapes.push(
        path(`M${copy - width} ${SCENE_HEIGHT} Q${copy + lean} ${SCENE_HEIGHT * 0.5} ${copy + lean * 0.4 - width * 0.4} 0 L${copy + lean * 0.4 + width * 0.4} 0 Q${copy + lean + width} ${SCENE_HEIGHT * 0.5} ${copy + width} ${SCENE_HEIGHT} Z`, { fill: color }),
      );
      for (let blob = 0; blob < 4; blob += 1) {
        shapes.push(circle(copy + random.between(-90, 90), random.between(0, 160), random.between(50, 90), { fill: color }));
      }
    }
  }
  const ground = (x: number): number =>
    periodicHeight(x, SCENE_HEIGHT - 190, [
      { amplitude: 26, cycles: 5, phase: 0.8 },
      { amplitude: 10, cycles: 13, phase: 2.1 },
    ]);
  return {
    name: 'mountains',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    svg: svgDocument(
      SCENE_WIDTH,
      SCENE_HEIGHT,
      [
        linearGradient('distance-mist', [
          { offset: 0, color: HAZE, opacity: 0 },
          { offset: 1, color: HAZE, opacity: 0.7 },
        ]),
      ],
      [
        group({ opacity: 0.85 }, shapes),
        path(ridgePath(160, ground, SCENE_HEIGHT), { fill: color }),
        rect(0, 300, SCENE_WIDTH, SCENE_HEIGHT - 300, { fill: 'url(#distance-mist)' }),
      ],
    ),
  };
};

const forestLayer = (
  name: string,
  haze: number,
  seed: number,
  trees: readonly { readonly x: number; readonly width: number; readonly top: number }[],
  bushes: { readonly baseY: number; readonly count: number; readonly radius: readonly [number, number] },
  fronds: number,
  shade: number,
): ArtAsset => {
  const tones = hazeTones(hazeTones(LUSH_TONES, SHADOW, shade), HAZE, haze);
  const random = createSeededRandom(seed);
  const spores = Array.from({ length: 16 }, () =>
    circle(random.between(0, SCENE_WIDTH), random.between(80, SCENE_HEIGHT - 160), random.between(2, 5), { fill: SPORE, opacity: random.between(0.4, 0.9) }),
  );
  const trunks = trees.flatMap((tree, index) =>
    wrappedCopies(tree.x, tree.width * 4).map((copy) =>
      twistedTree(
        {
          x: copy,
          bottom: SCENE_HEIGHT + 20,
          top: tree.top,
          width: tree.width,
          sway: random.between(30, 70),
          branches: 4,
          prefix: name,
          tones,
        },
        createSeededRandom(seed * 7 + index),
      ),
    ),
  );
  return {
    name,
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    svg: svgDocument(
      SCENE_WIDTH,
      SCENE_HEIGHT,
      [
        ...foliageGradients(name, tones),
        groundShade(),
        blurFilter(`${name}-spore-glow`, 3),
        linearGradient(`${name}-floor-mist`, [
          { offset: 0, color: HAZE, opacity: 0 },
          { offset: 1, color: HAZE, opacity: haze * 0.6 },
        ]),
      ],
      [
        group({}, trunks),
        hangingFronds(fronds, [70, 140], name, tones, seed + 3),
        bushRow(bushes.baseY, bushes.count, bushes.radius, name, tones, seed + 5),
        rect(0, SCENE_HEIGHT - 120, SCENE_WIDTH, 120, { fill: tones.dark }),
        rect(0, SCENE_HEIGHT - 260, SCENE_WIDTH, 260, { fill: `url(#${name}-floor-mist)` }),
        rect(0, SCENE_HEIGHT - 200, SCENE_WIDTH, 200, { fill: 'url(#ground-shade)' }),
        group({ filter: `url(#${name}-spore-glow)` }, spores),
      ],
    ),
  };
};

export const renderLushFarForest = (): ArtAsset =>
  forestLayer(
    'farForest',
    0.5,
    41,
    [
      { x: 90, width: 30, top: 40 },
      { x: 300, width: 24, top: 90 },
      { x: 520, width: 34, top: 20 },
      { x: 760, width: 26, top: 70 },
      { x: 980, width: 32, top: 30 },
      { x: 1180, width: 22, top: 110 },
    ],
    { baseY: SCENE_HEIGHT - 150, count: 14, radius: [60, 95] },
    16,
    0.2,
  );

export const renderLushMidForest = (): ArtAsset =>
  forestLayer(
    'midForest',
    0.22,
    77,
    [
      { x: 150, width: 62, top: -40 },
      { x: 560, width: 74, top: -60 },
      { x: 960, width: 58, top: -30 },
    ],
    { baseY: SCENE_HEIGHT - 110, count: 11, radius: [85, 130] },
    12,
    0.35,
  );

export const renderLushNearForest = (): ArtAsset => {
  const tones = hazeTones(LUSH_TONES, SHADOW, 0.66);
  return {
    name: 'nearForest',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    svg: svgDocument(
      SCENE_WIDTH,
      SCENE_HEIGHT,
      [...foliageGradients('near', tones), groundShade()],
      [
        bushRow(SCENE_HEIGHT - 90, 9, [110, 160], 'near', tones, 913),
        rect(0, SCENE_HEIGHT - 100, SCENE_WIDTH, 100, { fill: tones.dark }),
        rect(0, SCENE_HEIGHT - 220, SCENE_WIDTH, 220, { fill: 'url(#ground-shade)' }),
      ],
    ),
  };
};

export const renderLushBush = (name: string, seed: number, radius: number, width: number, height: number): ArtAsset => {
  const tones = hazeTones(LUSH_TONES, SHADOW, 0.6);
  const random = createSeededRandom(seed);
  const pad = Math.round(radius * 0.7);
  const parts = [
    bush({ x: pad + width * 0.3, baseY: height, radius: radius * 0.8, leaves: 30, prefix: name, tones }, random),
    bush({ x: pad + width * 0.7, baseY: height, radius: radius * 0.85, leaves: 30, prefix: name, tones }, random),
    bush({ x: pad + width * 0.5, baseY: height, radius, leaves: 40, prefix: name, tones }, random),
  ];
  return {
    name,
    width: width + pad * 2,
    height,
    svg: svgDocument(width + pad * 2, height, foliageGradients(name, tones), [group({}, parts)]),
  };
};

export const renderLushFrond = (name: string, seed: number): ArtAsset => {
  const tones = hazeTones(LUSH_TONES, '#04100a', 0.55);
  const width = 760;
  const height = 440;
  const random = createSeededRandom(seed);
  const leaves = Array.from({ length: 9 }, () => {
    const length = random.between(200, 380);
    return leaf(
      width / 2 + random.between(-40, 40),
      -10,
      length,
      length * random.between(0.3, 0.4),
      180 + random.between(-38, 38),
      name,
      tones,
      random.next() < 0.25,
      random.between(-length * 0.25, length * 0.25),
    );
  });
  return {
    name,
    width,
    height,
    svg: svgDocument(width, height, foliageGradients(name, tones), [group({}, leaves)]),
  };
};

const tuftAsset = (
  name: string,
  width: number,
  height: number,
  body: (tones: typeof LUSH_TONES) => string[],
  pad = 0,
): ArtAsset => ({
  name,
  width: width + pad * 2,
  height: height + pad,
  svg: svgDocument(width + pad * 2, height + pad, foliageGradients(name, LUSH_TONES), [
    group({ transform: `translate(${String(pad)} ${String(pad)})` }, body(LUSH_TONES)),
  ]),
});

export const renderGroundPlants = (): ArtAsset[] => [
  tuftAsset('tuftGrass', 120, 90, (tones) => {
    const random = createSeededRandom(61);
    return Array.from({ length: 11 }, (_, index) => {
      const length = random.between(45, 82);
      return leaf(60 + random.between(-26, 26), 88, length, length * 0.26, -50 + index * 10 + random.between(-6, 6), 'tuftGrass', tones, index % 4 === 0, random.between(-8, 8));
    });
  }),
  tuftAsset('tuftFern', 150, 150, (tones) => {
    const random = createSeededRandom(67);
    const stem = spiralPath(96, 34, 20, 1.3, 1, Math.PI);
    const fronds = Array.from({ length: 8 }, (_, index) => {
      const length = random.between(55, 95);
      return leaf(75 + random.between(-18, 18), 148, length, length * 0.34, -70 + index * 20 + random.between(-8, 8), 'tuftFern', tones, index % 3 === 1, random.between(-10, 10));
    });
    return [
      path(`M70 148 Q66 70 96 54`, { fill: 'none', stroke: tones.outline, 'stroke-width': 8, 'stroke-linecap': 'round' }),
      path(`M70 148 Q66 70 96 54`, { fill: 'none', stroke: tones.base, 'stroke-width': 5, 'stroke-linecap': 'round' }),
      path(stem, { fill: 'none', stroke: tones.outline, 'stroke-width': 8, 'stroke-linecap': 'round' }),
      path(stem, { fill: 'none', stroke: tones.light, 'stroke-width': 5, 'stroke-linecap': 'round' }),
      ...fronds,
    ];
  }, 40),
  tuftAsset('tuftBloom', 130, 130, (tones) => {
    const random = createSeededRandom(71);
    const leaves = Array.from({ length: 7 }, (_, index) => {
      const length = random.between(40, 70);
      return leaf(65 + random.between(-16, 16), 128, length, length * 0.4, -65 + index * 22, 'tuftBloom', tones, index === 3, random.between(-8, 8));
    });
    return [
      path('M65 128 Q58 70 70 34', { fill: 'none', stroke: tones.outline, 'stroke-width': 6, 'stroke-linecap': 'round' }),
      path('M65 128 Q58 70 70 34', { fill: 'none', stroke: tones.base, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
      ...leaves,
      circle(70, 30, 13, { fill: '#e8f59a', stroke: tones.outline, 'stroke-width': 2.5 }),
      circle(66, 26, 5, { fill: '#ffffff', opacity: 0.8 }),
    ];
  }, 36),
  tuftAsset('vineLeafy', 90, 300, (tones) => {
    const random = createSeededRandom(83);
    const stem = 'M45 0 C30 80 62 150 44 230 S40 280 48 296';
    const leaves = Array.from({ length: 9 }, (_, index) => {
      const y = 30 + index * 30;
      const side = index % 2 === 0 ? 1 : -1;
      const length = random.between(26, 38);
      return leaf(45 + side * 3, y, length, length * 0.45, side * random.between(110, 150), 'vineLeafy', tones, index % 3 === 0, side * 4);
    });
    return [
      path(stem, { fill: 'none', stroke: tones.outline, 'stroke-width': 6, 'stroke-linecap': 'round' }),
      path(stem, { fill: 'none', stroke: tones.base, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      ...leaves,
    ];
  }),
];
