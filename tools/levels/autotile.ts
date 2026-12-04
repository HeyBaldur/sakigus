export type SolidLookup = (column: number, row: number) => boolean;

export const TERRAIN_TILESET_COLUMNS = 4;

const COLUMN_FOR_SIDES = (openLeft: boolean, openRight: boolean): number => {
  if (openLeft && openRight) return 3;
  if (openLeft) return 0;
  if (openRight) return 2;
  return 1;
};

const ROW_FOR_SIDES = (openTop: boolean, openBottom: boolean): number => {
  if (openTop && openBottom) return 3;
  if (openTop) return 0;
  if (openBottom) return 2;
  return 1;
};

export const terrainGid = (solid: SolidLookup, column: number, row: number): number => {
  if (!solid(column, row)) return 0;
  const tileColumn = COLUMN_FOR_SIDES(!solid(column - 1, row), !solid(column + 1, row));
  const tileRow = ROW_FOR_SIDES(!solid(column, row - 1), !solid(column, row + 1));
  return tileRow * TERRAIN_TILESET_COLUMNS + tileColumn + 1;
};
