export const SCENE_WIDTH = 1280;
export const SCENE_HEIGHT = 720;

export interface ForestPalette {
  readonly skyTop: string;
  readonly skyBottom: string;
  readonly far: string;
  readonly near: string;
  readonly floor: string;
  readonly floorEdge: string;
  readonly light: string;
  readonly accent: string;
  readonly hazard: string;
  readonly ink: string;
  readonly glow: string;
}

export const FOREST_ROLES: readonly (keyof ForestPalette)[] = [
  'skyTop',
  'skyBottom',
  'far',
  'near',
  'floor',
  'floorEdge',
  'light',
  'accent',
  'hazard',
  'ink',
  'glow',
];

export interface ArtAsset {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly svg: string;
}

export interface Wave {
  readonly amplitude: number;
  readonly cycles: number;
  readonly phase: number;
}

export const periodicHeight = (x: number, base: number, waves: readonly Wave[]): number =>
  waves.reduce(
    (height, wave) => height + wave.amplitude * Math.sin((2 * Math.PI * wave.cycles * x) / SCENE_WIDTH + wave.phase),
    base,
  );

export const wrappedCopies = (x: number, halfWidth: number): number[] => {
  const copies = [x];
  if (x - halfWidth < 0) copies.push(x + SCENE_WIDTH);
  if (x + halfWidth > SCENE_WIDTH) copies.push(x - SCENE_WIDTH);
  return copies;
};

export const ridgePath = (samples: number, heightAt: (x: number) => number, floor: number): string => {
  const points = Array.from({ length: samples + 1 }, (_, index) => {
    const x = (index / samples) * SCENE_WIDTH;
    return `${x.toFixed(1)} ${heightAt(x).toFixed(1)}`;
  });
  return `M0 ${floor} L${points.join(' L')} L${SCENE_WIDTH} ${floor} Z`;
};
