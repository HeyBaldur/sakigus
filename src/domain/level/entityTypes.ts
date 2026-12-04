export const ENTITY_TYPES = {
  playerStart: { required: [], optional: ['facing'] },
  goal: { required: [], optional: [] },
  checkpoint: { required: [], optional: [] },
  gem: { required: [], optional: [] },
  relic: { required: ['secretId'], optional: [] },
  powerBlock: { required: ['contents'], optional: [] },
  breakableBlock: { required: [], optional: [] },
  enemy: {
    required: ['enemyType'],
    optional: ['facing', 'speed', 'sightRange', 'chargeSpeed', 'windUpSeconds', 'turnsAtLedges'],
  },
} as const satisfies Readonly<
  Record<string, { required: readonly string[]; optional: readonly string[] }>
>;

export type EntityType = keyof typeof ENTITY_TYPES;

export const BLOCK_CONTENTS = ['gem', 'growPotion', 'sparkOrb'] as const;

export const SOLID_ENTITY_TYPES: readonly string[] = ['powerBlock', 'breakableBlock'];

export const isEntityType = (candidate: string): candidate is EntityType =>
  candidate in ENTITY_TYPES;
