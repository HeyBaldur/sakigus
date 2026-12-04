export const VENDOR_PATH = 'assets/vendor';
export const FOREST_PATH = 'assets/generated/forest';
export const VENDOR_MANIFEST_KEY = 'vendor-manifest';

export interface SheetLayout {
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly frameCount: number;
  readonly columns: number;
}

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export interface AnimatedSheet extends SheetLayout {
  readonly frameRate: number;
  readonly loop: boolean;
}

export const HERO_ANIMATIONS = ['idle', 'run', 'runLegs', 'jump', 'attack'] as const;
export type HeroAnimation = (typeof HERO_ANIMATIONS)[number];

export interface HeroSheets {
  readonly anchorX: number;
  readonly anchorY: number;
  readonly hipY: number;
  readonly animations: Readonly<Record<HeroAnimation, AnimatedSheet>>;
}

export const CREATURE_SPRITES = ['mossgrub', 'thornback'] as const;
export type CreatureSpriteKey = (typeof CREATURE_SPRITES)[number];

export interface CreatureSheets {
  readonly anchorX: number;
  readonly anchorY: number;
  readonly animations: Readonly<Record<string, AnimatedSheet>>;
}

export interface VendorManifest {
  readonly hero: HeroSheets;
  readonly mossSlime: Readonly<Record<'move', SheetLayout>>;
  readonly emberSlime: Readonly<Record<'move', SheetLayout>>;
  readonly mossgrub?: CreatureSheets;
  readonly thornback?: CreatureSheets;
}

export const HERO_FRAME_KEY = 'hero-frame';
export const HERO_FRAME = { width: 83, height: 112 } as const;
export const ENEMY_SPRITES = ['mossSlime', 'emberSlime'] as const;
export type EnemySpriteKey = (typeof ENEMY_SPRITES)[number] | CreatureSpriteKey;

export const heroSheetKey = (animation: HeroAnimation): string => `hero-${animation}`;
export const enemySheetKey = (enemy: string, clip = 'move'): string => `${enemy}-${clip}`;
export const forestKey = (name: string): string => `forest-${name}`;

export const TERRAIN_KEY = 'terrain';

export const BACKDROP_LAYERS = [
  { name: 'sky', scroll: 0, additive: false },
  { name: 'mountains', scroll: 0.06, additive: false },
  { name: 'farForest', scroll: 0.16, additive: false },
  { name: 'rays', scroll: 0.22, additive: true },
  { name: 'midForest', scroll: 0.34, additive: false },
  { name: 'nearForest', scroll: 0.55, additive: false },
] as const;

export const FOREST_SPRITES: Readonly<Record<string, ImageSize>> = {
  vignette: { width: 1280, height: 720 },
  fog: { width: 1280, height: 360 },
  leaf: { width: 24, height: 16 },
  glow: { width: 64, height: 64 },
  gem: { width: 48, height: 56 },
  runeBlock: { width: 64, height: 64 },
  spentBlock: { width: 64, height: 64 },
  crackedBlock: { width: 64, height: 64 },
  shard: { width: 20, height: 20 },
  potion: { width: 48, height: 60 },
  totem: { width: 64, height: 128 },
  totemActive: { width: 64, height: 128 },
  portal: { width: 184, height: 232 },
  portalCore: { width: 100, height: 140 },
  relic: { width: 48, height: 52 },
  heart: { width: 48, height: 44 },
  sparkOrb: { width: 56, height: 56 },
  bolt: { width: 32, height: 32 },
  bushWide: { width: 670, height: 240 },
  bushTall: { width: 686, height: 280 },
  bushSmall: { width: 454, height: 170 },
  frondA: { width: 760, height: 440 },
  frondB: { width: 760, height: 440 },
  tuftGrass: { width: 120, height: 90 },
  tuftFern: { width: 230, height: 190 },
  tuftBloom: { width: 202, height: 166 },
  vineLeafy: { width: 90, height: 300 },
};
