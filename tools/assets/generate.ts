import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderForest } from './forest/index.ts';
import { FOREST_ROLES, type ForestPalette } from './forest/layout.ts';

type ColorTable = Readonly<Record<string, string>>;

interface PaletteFile {
  readonly ui: ColorTable;
  readonly areas: Readonly<Record<string, ColorTable>>;
}

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const fromRoot = (...segments: string[]): string => resolve(projectRoot, ...segments);

const readPalettes = (): PaletteFile =>
  JSON.parse(readFileSync(fromRoot('content', 'art', 'palettes.json'), 'utf8')) as PaletteFile;

const readForestPalette = (palettes: PaletteFile): ForestPalette => {
  const forest = palettes.areas['world1'];
  const missing = FOREST_ROLES.filter((role) => forest?.[role] === undefined);
  if (forest === undefined || missing.length > 0) {
    throw new Error(`Forest palette is missing roles: ${missing.join(', ')}`);
  }
  return forest as unknown as ForestPalette;
};

const writeOutput = (path: string, content: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, 'utf8');
  process.stdout.write(`generated ${relative(projectRoot, path).split(sep).join('/')}\n`);
};

const toKebabCase = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const renderTokensCss = (palettes: PaletteFile): string => {
  const uiLines = Object.entries(palettes.ui).map(
    ([name, color]) => `  --ui-${toKebabCase(name)}: ${color};`,
  );
  const areaLines = Object.entries(palettes.areas).flatMap(([area, colors]) =>
    Object.entries(colors).map(
      ([role, color]) => `  --${toKebabCase(area)}-${toKebabCase(role)}: ${color};`,
    ),
  );
  return [':root {', ...uiLines, ...areaLines, '}', ''].join('\n');
};

const SWATCH_SIZE = 64;

const renderSwatchSvg = (colors: ColorTable): string => {
  const entries = Object.entries(colors);
  const width = entries.length * SWATCH_SIZE;
  const rects = entries.map(
    ([role, color], index) =>
      `  <rect x="${index * SWATCH_SIZE}" y="0" width="${SWATCH_SIZE}" height="${SWATCH_SIZE}" fill="${color}"><title>${role}</title></rect>`,
  );
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${SWATCH_SIZE}" viewBox="0 0 ${width} ${SWATCH_SIZE}">`,
    ...rects,
    '</svg>',
    '',
  ].join('\n');
};

const renderFavicon = (ui: ColorTable): string =>
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">',
    `  <rect x="4" y="4" width="56" height="56" rx="12" fill="${ui['ink'] ?? '#000000'}"/>`,
    `  <rect x="14" y="12" width="36" height="40" rx="4" fill="${ui['calm'] ?? '#000000'}"/>`,
    `  <line x1="32" y1="12" x2="32" y2="52" stroke="${ui['ink'] ?? '#000000'}" stroke-width="3"/>`,
    `  <path d="M32 18 L42 30 H22 Z" fill="${ui['promotion'] ?? '#000000'}"/>`,
    '</svg>',
    '',
  ].join('\n');

const palettes = readPalettes();
writeOutput(fromRoot('src', 'presentation', 'react', 'styles', 'tokens.css'), renderTokensCss(palettes));
writeOutput(fromRoot('public', 'favicon.svg'), renderFavicon(palettes.ui));
for (const [area, colors] of Object.entries(palettes.areas)) {
  writeOutput(fromRoot('public', 'assets', 'generated', 'palettes', `${area}.svg`), renderSwatchSvg(colors));
}


const forest = renderForest(readForestPalette(palettes));
for (const art of forest.assets) {
  writeOutput(fromRoot('public', 'assets', 'generated', 'forest', `${art.name}.svg`), art.svg);
}
writeOutput(fromRoot('public', 'assets', 'generated', 'forest', 'manifest.json'), forest.manifest);
