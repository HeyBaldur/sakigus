import { TILE_SIZE, type LevelEntity } from '../../../../domain/level/LevelDefinition.ts';

export interface WorldPoint {
  readonly x: number;
  readonly y: number;
}

export const progressKey = (kind: string, column: number, row: number): string =>
  `${kind}:${String(column)}:${String(row)}`;

export const tileKey = (column: number, row: number): string => `${String(column)}:${String(row)}`;

export const cellCenter = (entity: LevelEntity): WorldPoint => ({
  x: entity.column * TILE_SIZE + TILE_SIZE / 2,
  y: entity.row * TILE_SIZE + TILE_SIZE / 2,
});

export const cellFloor = (entity: LevelEntity): WorldPoint => ({
  x: entity.column * TILE_SIZE + TILE_SIZE / 2,
  y: (entity.row + 1) * TILE_SIZE,
});
