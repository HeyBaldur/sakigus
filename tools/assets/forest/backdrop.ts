import { darken, lighten } from '../color.ts';
import { createSeededRandom } from '../random.ts';
import { blurFilter, ellipse, group, linearGradient, path, radialGradient, rect, svgDocument } from '../svg.ts';
import {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  wrappedCopies,
  type ArtAsset,
  type ForestPalette,
} from './layout.ts';

export const renderLightRays = (palette: ForestPalette): ArtAsset => {
  const random = createSeededRandom(5);
  const rays = Array.from({ length: 7 }, (_, index) => {
    const x = 80 + index * 180 + random.between(-40, 40);
    const width = random.between(40, 110);
    const slant = 260;
    return path(`M${x} -20 L${x + width} -20 L${x + width + slant} ${SCENE_HEIGHT} L${x + slant - width * 0.4} ${SCENE_HEIGHT} Z`, {
      fill: 'url(#ray-gradient)',
      opacity: random.between(0.35, 0.8),
    });
  });
  return {
    name: 'rays',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    svg: svgDocument(
      SCENE_WIDTH,
      SCENE_HEIGHT,
      [
        linearGradient('ray-gradient', [
          { offset: 0, color: palette.light, opacity: 0.5 },
          { offset: 0.7, color: palette.light, opacity: 0.1 },
          { offset: 1, color: palette.light, opacity: 0 },
        ]),
        blurFilter('ray-blur', 10),
      ],
      [group({ filter: 'url(#ray-blur)' }, rays)],
    ),
  };
};

export const renderFog = (palette: ForestPalette): ArtAsset => {
  const random = createSeededRandom(23);
  const puffs = Array.from({ length: 22 }, (_, index) => {
    const x = (index / 22) * SCENE_WIDTH + random.between(-20, 20);
    const radiusX = random.between(120, 220);
    return wrappedCopies(x, radiusX).map((copy) =>
      ellipse(copy, random.between(150, 210), radiusX, random.between(40, 70), {
        fill: lighten(palette.skyBottom, 0.35),
        opacity: random.between(0.35, 0.7),
      }),
    );
  }).flat();
  return {
    name: 'fog',
    width: SCENE_WIDTH,
    height: 360,
    svg: svgDocument(SCENE_WIDTH, 360, [blurFilter('fog-blur', 26)], [group({ filter: 'url(#fog-blur)' }, puffs)]),
  };
};

export const renderLeaf = (palette: ForestPalette): ArtAsset => ({
  name: 'leaf',
  width: 24,
  height: 16,
  svg: svgDocument(24, 16, [], [
    path('M2 8 Q12 -2 22 8 Q12 18 2 8 Z', { fill: palette.accent, stroke: '#04100b', 'stroke-width': 1.5 }),
    path('M4 8 L20 8', { stroke: darken(palette.accent, 0.35), 'stroke-width': 1.2 }),
  ]),
});

export const renderVignette = (palette: ForestPalette): ArtAsset => ({
  name: 'vignette',
  width: SCENE_WIDTH,
  height: SCENE_HEIGHT,
  svg: svgDocument(
    SCENE_WIDTH,
    SCENE_HEIGHT,
    [
      radialGradient('vignette-gradient', [
        { offset: 0.6, color: darken(palette.ink, 0.2), opacity: 0 },
        { offset: 1, color: darken(palette.ink, 0.2), opacity: 0.55 },
      ]),
    ],
    [rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT, { fill: 'url(#vignette-gradient)' })],
  ),
});

export const renderGlow = (): ArtAsset => ({
  name: 'glow',
  width: 64,
  height: 64,
  svg: svgDocument(
    64,
    64,
    [
      radialGradient('glow-gradient', [
        { offset: 0, color: '#ffffff', opacity: 1 },
        { offset: 0.2, color: '#ffffff', opacity: 0.55 },
        { offset: 1, color: '#ffffff', opacity: 0 },
      ]),
    ],
    [rect(0, 0, 64, 64, { fill: 'url(#glow-gradient)' })],
  ),
});
