import { mix } from '../color.ts';
import { createSeededRandom, type SeededRandom } from '../random.ts';
import { group, linearGradient, path } from '../svg.ts';
import { SCENE_WIDTH, wrappedCopies } from './layout.ts';

export interface FoliageTones {
  readonly dark: string;
  readonly base: string;
  readonly light: string;
  readonly glint: string;
  readonly bark: string;
  readonly barkLight: string;
  readonly outline: string;
}

export const LUSH_TONES: FoliageTones = {
  dark: '#10291a',
  base: '#24572c',
  light: '#4f8f3a',
  glint: '#9fd56a',
  bark: '#2f3f22',
  barkLight: '#6a7d45',
  outline: '#07120b',
};

export const hazeTones = (tones: FoliageTones, haze: string, amount: number): FoliageTones => ({
  dark: mix(tones.dark, haze, amount),
  base: mix(tones.base, haze, amount),
  light: mix(tones.light, haze, amount),
  glint: mix(tones.glint, haze, amount),
  bark: mix(tones.bark, haze, amount),
  barkLight: mix(tones.barkLight, haze, amount),
  outline: mix(tones.outline, haze, amount),
});

export const foliageGradients = (prefix: string, tones: FoliageTones): string[] => [
  linearGradient(
    `${prefix}-leaf`,
    [
      { offset: 0, color: tones.dark },
      { offset: 0.55, color: tones.base },
      { offset: 1, color: tones.light },
    ],
    { x1: 0, y1: 1, x2: 0, y2: 0 },
  ),
  linearGradient(
    `${prefix}-leaf-lit`,
    [
      { offset: 0, color: tones.base },
      { offset: 0.6, color: tones.light },
      { offset: 1, color: tones.glint },
    ],
    { x1: 0, y1: 1, x2: 0, y2: 0 },
  ),
  linearGradient(
    `${prefix}-bark`,
    [
      { offset: 0, color: tones.outline },
      { offset: 0.35, color: tones.bark },
      { offset: 0.8, color: tones.barkLight },
      { offset: 1, color: tones.bark },
    ],
    { x1: 0, y1: 0, x2: 1, y2: 0 },
  ),
];

const fixed = (value: number): string => value.toFixed(1);

export const spiralPath = (
  cx: number,
  cy: number,
  radius: number,
  turns: number,
  direction: 1 | -1,
  startAngle: number,
): string => {
  const steps = Math.ceil(turns * 28);
  const points: string[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const progress = index / steps;
    const angle = startAngle + direction * progress * turns * Math.PI * 2;
    const distance = radius * (1 - progress * 0.92);
    points.push(`${fixed(cx + Math.cos(angle) * distance)} ${fixed(cy + Math.sin(angle) * distance)}`);
  }
  return `M${points.join(' L')}`;
};

export const leaf = (
  x: number,
  y: number,
  length: number,
  width: number,
  angle: number,
  prefix: string,
  tones: FoliageTones,
  lit: boolean,
  bend: number,
): string => {
  const half = width / 2;
  const outlineWidth = Math.max(1.2, width * 0.06);
  const blade = [
    'M0 0',
    `C${fixed(half * 1.25)} ${fixed(-length * 0.2)} ${fixed(half * 1.1 + bend * 0.5)} ${fixed(-length * 0.72)} ${fixed(bend)} ${fixed(-length)}`,
    `C${fixed(-half * 0.9 + bend * 0.5)} ${fixed(-length * 0.72)} ${fixed(-half * 1.25)} ${fixed(-length * 0.2)} 0 0`,
    'Z',
  ].join(' ');
  return group({ transform: `translate(${fixed(x)} ${fixed(y)}) rotate(${fixed(angle)})` }, [
    path(blade, {
      fill: `url(#${prefix}-leaf${lit ? '-lit' : ''})`,
      stroke: tones.outline,
      'stroke-width': outlineWidth,
      'stroke-linejoin': 'round',
    }),
    path(`M0 ${fixed(-length * 0.05)} Q${fixed(bend * 0.2)} ${fixed(-length * 0.5)} ${fixed(bend * 0.85)} ${fixed(-length * 0.9)}`, {
      fill: 'none',
      stroke: tones.dark,
      'stroke-width': Math.max(1, width * 0.05),
      opacity: 0.6,
    }),
    path(`M${fixed(half * 0.35)} ${fixed(-length * 0.2)} Q${fixed(half * 0.55)} ${fixed(-length * 0.55)} ${fixed(bend * 0.7 + half * 0.15)} ${fixed(-length * 0.85)}`, {
      fill: 'none',
      stroke: tones.glint,
      'stroke-width': Math.max(1, width * 0.07),
      'stroke-linecap': 'round',
      opacity: lit ? 0.7 : 0.35,
    }),
  ]);
};

export interface BushSpec {
  readonly x: number;
  readonly baseY: number;
  readonly radius: number;
  readonly leaves: number;
  readonly prefix: string;
  readonly tones: FoliageTones;
}

export const bush = (spec: BushSpec, random: SeededRandom): string => {
  const { x, baseY, radius, prefix, tones } = spec;
  const back: string[] = [];
  const front: string[] = [];
  for (let index = 0; index < spec.leaves; index += 1) {
    const share = index / spec.leaves;
    const angle = random.between(-78, 78);
    const length = radius * random.between(0.75, 1.15) * (1 - Math.abs(angle) / 260);
    const width = length * random.between(0.32, 0.46);
    const originX = x + random.between(-radius * 0.45, radius * 0.45);
    const originY = baseY - random.between(0, radius * 0.25);
    const bend = random.between(-length * 0.18, length * 0.18);
    const target = share < 0.55 ? back : front;
    target.push(leaf(originX, originY, length, width, angle, prefix, tones, share > 0.8, bend));
  }
  const mass = path(
    `M${fixed(x - radius * 1.05)} ${fixed(baseY)} Q${fixed(x - radius * 0.9)} ${fixed(baseY - radius * 0.75)} ${fixed(x)} ${fixed(baseY - radius * 0.8)} Q${fixed(x + radius * 0.9)} ${fixed(baseY - radius * 0.75)} ${fixed(x + radius * 1.05)} ${fixed(baseY)} Z`,
    { fill: tones.dark },
  );
  return group({}, [mass, ...back, ...front]);
};

export const bushRow = (
  baseY: number,
  count: number,
  radius: readonly [number, number],
  prefix: string,
  tones: FoliageTones,
  seed: number,
): string => {
  const random = createSeededRandom(seed);
  const bushes: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const x = (index / count) * SCENE_WIDTH + random.between(-20, 20);
    const size = random.between(radius[0], radius[1]);
    for (const copy of wrappedCopies(x, size * 1.4)) {
      bushes.push(
        bush(
          { x: copy, baseY: baseY + random.between(-10, 10), radius: size, leaves: 26, prefix, tones },
          createSeededRandom(seed * 31 + index),
        ),
      );
    }
  }
  return group({}, bushes);
};

export interface TreeSpec {
  readonly x: number;
  readonly bottom: number;
  readonly top: number;
  readonly width: number;
  readonly sway: number;
  readonly branches: number;
  readonly prefix: string;
  readonly tones: FoliageTones;
}

export const twistedTree = (spec: TreeSpec, random: SeededRandom): string => {
  const { x, bottom, top, width, prefix, tones } = spec;
  const segments = 24;
  const phase = random.between(0, Math.PI * 2);
  const centre = (progress: number): number =>
    x + Math.sin(progress * Math.PI * 1.6 + phase) * spec.sway * progress;
  const halfWidth = (progress: number): number =>
    (width / 2) * (1 - progress * 0.45) + (progress < 0.12 ? (0.12 - progress) * width * 4 : 0);
  const left: string[] = [];
  const right: string[] = [];
  for (let index = 0; index <= segments; index += 1) {
    const progress = index / segments;
    const y = bottom - (bottom - top) * progress;
    left.push(`${fixed(centre(progress) - halfWidth(progress))} ${fixed(y)}`);
    right.unshift(`${fixed(centre(progress) + halfWidth(progress))} ${fixed(y)}`);
  }
  const trunk = path(`M${left.join(' L')} L${right.join(' L')} Z`, {
    fill: `url(#${prefix}-bark)`,
    stroke: tones.outline,
    'stroke-width': Math.max(1.5, width * 0.05),
    'stroke-linejoin': 'round',
  });
  const grooves: string[] = [];
  for (let groove = 0; groove < 4; groove += 1) {
    const offset = random.between(-0.6, 0.6);
    const from = random.between(0.05, 0.5);
    const to = from + random.between(0.2, 0.4);
    const points: string[] = [];
    for (let step = 0; step <= 8; step += 1) {
      const progress = from + ((to - from) * step) / 8;
      points.push(
        `${fixed(centre(progress) + offset * halfWidth(progress))} ${fixed(bottom - (bottom - top) * progress)}`,
      );
    }
    grooves.push(
      path(`M${points.join(' L')}`, {
        fill: 'none',
        stroke: tones.outline,
        'stroke-width': Math.max(1, width * 0.035),
        opacity: 0.45,
        'stroke-linecap': 'round',
      }),
    );
  }
  const limbs: string[] = [];
  const foliage: string[] = [];
  for (let branch = 0; branch < spec.branches; branch += 1) {
    const progress = 0.35 + (branch / Math.max(1, spec.branches)) * 0.6 + random.between(-0.04, 0.04);
    const side = branch % 2 === 0 ? 1 : -1;
    const startX = centre(progress);
    const startY = bottom - (bottom - top) * progress;
    const reach = width * random.between(1.6, 2.6);
    const endX = startX + side * reach;
    const endY = startY - reach * random.between(0.25, 0.6);
    const thickness = Math.max(3, width * 0.22 * (1 - progress * 0.4));
    const limb = `M${fixed(startX)} ${fixed(startY)} Q${fixed(startX + side * reach * 0.5)} ${fixed(startY + reach * 0.1)} ${fixed(endX)} ${fixed(endY)}`;
    limbs.push(
      path(limb, { fill: 'none', stroke: tones.outline, 'stroke-width': thickness + 3, 'stroke-linecap': 'round' }),
      path(limb, { fill: 'none', stroke: tones.bark, 'stroke-width': thickness, 'stroke-linecap': 'round' }),
    );
    const curlRadius = thickness * random.between(1.6, 2.4);
    const curl = spiralPath(endX + side * curlRadius * 0.2, endY - curlRadius, curlRadius, 1.4, side > 0 ? -1 : 1, Math.PI / 2);
    limbs.push(
      path(curl, { fill: 'none', stroke: tones.outline, 'stroke-width': thickness * 0.75 + 3, 'stroke-linecap': 'round' }),
      path(curl, { fill: 'none', stroke: tones.barkLight, 'stroke-width': thickness * 0.75, 'stroke-linecap': 'round' }),
    );
    for (let index = 0; index < 7; index += 1) {
      const along = random.between(0.35, 1);
      const leafX = startX + (endX - startX) * along;
      const leafY = startY + (endY - startY) * along;
      const length = width * random.between(0.9, 1.5);
      foliage.push(
        leaf(leafX, leafY, length, length * 0.42, side * random.between(10, 80) + random.between(-30, 10), prefix, tones, random.next() < 0.4, random.between(-length * 0.2, length * 0.2)),
      );
    }
  }
  const crown: string[] = [];
  const crownX = centre(1);
  for (let index = 0; index < 30; index += 1) {
    const length = width * random.between(1.1, 2);
    crown.push(
      leaf(crownX + random.between(-width, width), top + random.between(-width * 0.2, width * 0.6), length, length * 0.4, random.between(-100, 100), prefix, tones, index > 20, random.between(-length * 0.2, length * 0.2)),
    );
  }
  return group({}, [...limbs, trunk, ...grooves, ...foliage, ...crown]);
};

export const hangingFronds = (
  count: number,
  length: readonly [number, number],
  prefix: string,
  tones: FoliageTones,
  seed: number,
): string => {
  const random = createSeededRandom(seed);
  const fronds: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const x = (index / count) * SCENE_WIDTH + random.between(-30, 30);
    const size = random.between(length[0], length[1]);
    for (const copy of wrappedCopies(x, size)) {
      fronds.push(
        leaf(copy, random.between(-30, 10), size, size * random.between(0.3, 0.42), 180 + random.between(-35, 35), prefix, tones, random.next() < 0.3, random.between(-size * 0.25, size * 0.25)),
      );
    }
  }
  return group({}, fronds);
};
