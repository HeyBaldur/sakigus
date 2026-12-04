import { failure, success, type Result } from '../shared/Result.ts';
import { ENTITY_TYPES, isEntityType } from './entityTypes.ts';
import {
  TILE_SIZE,
  type EntityProperties,
  type LevelDefinition,
  type LevelEntity,
} from './LevelDefinition.ts';

type UnknownRecord = Readonly<Record<string, unknown>>;

const isRecord = (candidate: unknown): candidate is UnknownRecord =>
  typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate);

const asArray = (candidate: unknown): readonly unknown[] =>
  Array.isArray(candidate) ? candidate : [];

const readProperties = (candidate: unknown): EntityProperties => {
  const entries = asArray(candidate)
    .filter(isRecord)
    .filter((property) => typeof property['name'] === 'string')
    .map((property) => [property['name'] as string, property['value']] as const)
    .filter((entry): entry is readonly [string, string | number | boolean] =>
      ['string', 'number', 'boolean'].includes(typeof entry[1]),
    );
  return Object.fromEntries(entries);
};

const findLayer = (map: UnknownRecord, name: string, type: string): UnknownRecord | undefined =>
  asArray(map['layers'])
    .filter(isRecord)
    .find((layer) => layer['name'] === name && layer['type'] === type);

const parseEntity = (candidate: UnknownRecord): Result<LevelEntity, string> => {
  const type = candidate['type'] ?? candidate['class'];
  if (typeof type !== 'string' || !isEntityType(type)) {
    return failure(`unknown entity type ${String(type)}`);
  }
  const x = candidate['x'];
  const y = candidate['y'];
  const id = candidate['id'];
  if (typeof x !== 'number' || typeof y !== 'number' || typeof id !== 'number') {
    return failure(`entity ${type} is missing its position`);
  }
  const properties = readProperties(candidate['properties']);
  const schema: { readonly required: readonly string[]; readonly optional: readonly string[] } =
    ENTITY_TYPES[type];
  const missing = schema.required.filter((name) => !(name in properties));
  if (missing.length > 0)
    return failure(`entity ${String(id)} (${type}) misses ${missing.join(', ')}`);
  const allowed = [...schema.required, ...schema.optional];
  const unknown = Object.keys(properties).filter((name) => !allowed.includes(name));
  if (unknown.length > 0)
    return failure(`entity ${String(id)} (${type}) has unknown ${unknown.join(', ')}`);
  return success({
    id,
    type,
    column: Math.floor(x / TILE_SIZE),
    row: Math.floor(y / TILE_SIZE),
    properties,
  });
};

const readMapProperty = (map: UnknownRecord, name: string): unknown =>
  readProperties(map['properties'])[name];

export const parseTiledLevel = (candidate: unknown): Result<LevelDefinition, string> => {
  if (!isRecord(candidate)) return failure('level is not an object');
  const { width, height, tilewidth } = candidate;
  if (typeof width !== 'number' || typeof height !== 'number') return failure('level has no size');
  if (tilewidth !== TILE_SIZE) return failure(`tiles must be ${String(TILE_SIZE)} px`);
  const terrainLayer = findLayer(candidate, 'terrain', 'tilelayer');
  const terrain = asArray(terrainLayer?.['data']);
  if (terrain.length !== width * height || !terrain.every((gid) => Number.isInteger(gid))) {
    return failure('terrain layer is missing or has the wrong size');
  }
  const entityLayer = findLayer(candidate, 'entities', 'objectgroup');
  if (entityLayer === undefined) return failure('entities layer is missing');
  const entities: LevelEntity[] = [];
  for (const object of asArray(entityLayer['objects']).filter(isRecord)) {
    const parsed = parseEntity(object);
    if (!parsed.ok) return parsed;
    entities.push(parsed.value);
  }
  const levelId = readMapProperty(candidate, 'levelId');
  const world = readMapProperty(candidate, 'world');
  const nameKey = readMapProperty(candidate, 'nameKey');
  const timeLimitSeconds = readMapProperty(candidate, 'timeLimitSeconds');
  if (typeof levelId !== 'string' || typeof nameKey !== 'string')
    return failure('level id or name key missing');
  if (typeof world !== 'number' || typeof timeLimitSeconds !== 'number')
    return failure('world or time limit missing');
  return success({
    levelId,
    world,
    nameKey,
    timeLimitSeconds,
    columns: width,
    rows: height,
    terrain: terrain as number[],
    entities,
  });
};
