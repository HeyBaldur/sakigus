export interface LegendEntry {
  readonly type: string;
  readonly properties: Readonly<Record<string, string | number | boolean>>;
}

export const TERRAIN_SYMBOL = '#';

export const LEGEND: Readonly<Record<string, LegendEntry>> = {
  S: { type: 'playerStart', properties: { facing: 'right' } },
  G: { type: 'goal', properties: {} },
  K: { type: 'checkpoint', properties: {} },
  g: { type: 'gem', properties: {} },
  '?': { type: 'powerBlock', properties: { contents: 'gem' } },
  P: { type: 'powerBlock', properties: { contents: 'growPotion' } },
  O: { type: 'powerBlock', properties: { contents: 'sparkOrb' } },
  B: { type: 'breakableBlock', properties: {} },
  e: { type: 'enemy', properties: { enemyType: 'mossSlime', facing: 'left' } },
  c: { type: 'enemy', properties: { enemyType: 'emberSlime', facing: 'left' } },
  m: { type: 'enemy', properties: { enemyType: 'mossgrub', facing: 'left' } },
  t: { type: 'enemy', properties: { enemyType: 'thornback', facing: 'left' } },
};

export const RELIC_SYMBOL = 'r';
