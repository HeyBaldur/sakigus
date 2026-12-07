import Phaser from 'phaser';
import { TILE_SIZE, type LevelDefinition } from '../../../../domain/level/LevelDefinition.ts';
import { TERRAIN_KEY } from '../forest/forestArt.ts';
import { DEPTH } from './levelDecor.ts';

export const ONE_WAY_FIRST_TILE = 12;

export const isOneWayTile = (tileIndex: number): boolean => tileIndex >= ONE_WAY_FIRST_TILE;

export const buildTerrain = (
  scene: Phaser.Scene,
  level: LevelDefinition,
): Phaser.Tilemaps.TilemapLayer => {
  const rows = Array.from({ length: level.rows }, (_, row) =>
    Array.from(
      { length: level.columns },
      (_, column) => (level.terrain[row * level.columns + column] ?? 0) - 1,
    ),
  );
  const map = scene.make.tilemap({ data: rows, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
  const tileset = map.addTilesetImage(TERRAIN_KEY, TERRAIN_KEY, TILE_SIZE, TILE_SIZE, 0, 0);
  if (tileset === null) throw new Error('Terrain tileset failed to load');
  const layer = map.createLayer(0, tileset, 0, 0);
  if (!(layer instanceof Phaser.Tilemaps.TilemapLayer))
    throw new Error('Terrain layer failed to build');
  layer.setCollisionByExclusion([-1]);
  layer.forEachTile((tile) => {
    if (isOneWayTile(tile.index)) tile.setCollision(false, false, true, false);
  });
  layer.setDepth(DEPTH.terrain);
  return layer;
};
