import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TERRAIN_TILESET_COLUMNS, terrainGid } from './autotile.ts';
import { LEGEND, RELIC_SYMBOL, TERRAIN_SYMBOL } from './legend.ts';

const TILE = 64;
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceDirectory = resolve(projectRoot, 'content', 'levels', 'source');
const outputDirectory = resolve(projectRoot, 'content', 'levels');

interface LevelMeta {
  readonly levelId: string;
  readonly world: number;
  readonly nameKey: string;
  readonly timeLimitSeconds: number;
}

interface TiledProperty {
  name: string;
  type: string;
  value: string | number | boolean;
}

const toProperties = (
  values: Readonly<Record<string, string | number | boolean>>,
): TiledProperty[] =>
  Object.entries(values).map(([name, value]) => ({
    name,
    type:
      typeof value === 'number'
        ? Number.isInteger(value)
          ? 'int'
          : 'float'
        : typeof value === 'boolean'
          ? 'bool'
          : 'string',
    value,
  }));

const buildLevel = (rows: readonly string[], meta: LevelMeta): string => {
  const height = rows.length;
  const width = Math.max(...rows.map((row) => row.length));
  const symbolAt = (column: number, row: number): string => rows[row]?.[column] ?? '.';
  const solid = (column: number, row: number): boolean => {
    if (column < 0 || column >= width || row >= height) return true;
    if (row < 0) return false;
    return symbolAt(column, row) === TERRAIN_SYMBOL;
  };
  const data: number[] = [];
  const objects: object[] = [];
  let nextObjectId = 1;
  let relicCount = 0;
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      data.push(terrainGid(solid, column, row));
      const symbol = symbolAt(column, row);
      const entry =
        symbol === RELIC_SYMBOL
          ? {
              type: 'relic',
              properties: { secretId: `${meta.levelId}-relic-${String((relicCount += 1))}` },
            }
          : LEGEND[symbol];
      if (entry === undefined) continue;
      objects.push({
        id: nextObjectId,
        name: '',
        type: entry.type,
        x: column * TILE,
        y: row * TILE,
        width: TILE,
        height: TILE,
        rotation: 0,
        visible: true,
        properties: toProperties(entry.properties),
      });
      nextObjectId += 1;
    }
  }
  const map = {
    type: 'map',
    version: '1.10',
    tiledversion: '1.11.0',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    width,
    height,
    tilewidth: TILE,
    tileheight: TILE,
    infinite: false,
    nextlayerid: 3,
    nextobjectid: nextObjectId,
    properties: toProperties({ ...meta }),
    tilesets: [
      {
        firstgid: 1,
        name: 'terrain',
        tilewidth: TILE,
        tileheight: TILE,
        tilecount: TERRAIN_TILESET_COLUMNS * 4,
        columns: TERRAIN_TILESET_COLUMNS,
        image: '../../public/assets/vendor/terrain.png',
        imagewidth: TILE * TERRAIN_TILESET_COLUMNS,
        imageheight: TILE * 4,
        margin: 0,
        spacing: 0,
      },
    ],
    layers: [
      {
        id: 1,
        name: 'terrain',
        type: 'tilelayer',
        width,
        height,
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        data,
      },
      {
        id: 2,
        name: 'entities',
        type: 'objectgroup',
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        draworder: 'topdown',
        objects,
      },
    ],
  };
  return `${JSON.stringify(map)}\n`;
};

for (const file of readdirSync(sourceDirectory).filter((name) => name.endsWith('.txt'))) {
  const id = file.replace(/\.txt$/, '');
  const rows = readFileSync(resolve(sourceDirectory, file), 'utf8')
    .split('\n')
    .filter((row) => row.length > 0);
  const meta = JSON.parse(
    readFileSync(resolve(sourceDirectory, `${id}.meta.json`), 'utf8'),
  ) as LevelMeta;
  writeFileSync(resolve(outputDirectory, `${id}.json`), buildLevel(rows, meta), 'utf8');
  process.stdout.write(`built content/levels/${id}.json\n`);
}
