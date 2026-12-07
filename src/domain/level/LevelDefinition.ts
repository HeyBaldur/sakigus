export const TILE_SIZE = 64;

export type EntityProperties = Readonly<Record<string, string | number | boolean>>;

export interface LevelEntity {
  readonly id: number;
  readonly type: string;
  readonly column: number;
  readonly row: number;
  readonly properties: EntityProperties;
}

export interface LevelDefinition {
  readonly levelId: string;
  readonly world: number;
  readonly nameKey: string;
  readonly timeLimitSeconds: number;
  readonly columns: number;
  readonly rows: number;
  readonly terrain: readonly number[];
  readonly entities: readonly LevelEntity[];
}

export const isSolid = (level: LevelDefinition, column: number, row: number): boolean => {
  if (column < 0 || column >= level.columns) return true;
  if (row < 0) return false;
  if (row >= level.rows) return false;
  return (level.terrain[row * level.columns + column] ?? 0) !== 0;
};

export const ONE_WAY_FIRST_GID = 13;

export const isOneWay = (level: LevelDefinition, column: number, row: number): boolean =>
  (level.terrain[row * level.columns + column] ?? 0) >= ONE_WAY_FIRST_GID;

export const entitiesOfType = (level: LevelDefinition, type: string): LevelEntity[] =>
  level.entities.filter((entity) => entity.type === type);
