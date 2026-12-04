import palettes from '../../../content/art/palettes.json';

export type AreaKey = keyof typeof palettes.areas;

export type AreaPaletteRole = keyof (typeof palettes.areas)['world1'];

export type AreaPalette = Readonly<Record<AreaPaletteRole, number>>;

const hexToNumber = (hex: string): number => Number.parseInt(hex.slice(1), 16);

export const areaPalette = (area: AreaKey): AreaPalette => {
  const source: Readonly<Record<AreaPaletteRole, string>> = palettes.areas[area];
  const entries = Object.entries(source).map(([role, hex]) => [role, hexToNumber(hex)] as const);
  return Object.fromEntries(entries) as AreaPalette;
};

export type UiColorName = keyof typeof palettes.ui;

export const uiColor = (name: UiColorName): string => palettes.ui[name];
