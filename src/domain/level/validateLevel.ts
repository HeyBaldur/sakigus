import {
  entitiesOfType,
  isOneWay,
  isSolid,
  type LevelDefinition,
  type LevelEntity,
} from './LevelDefinition.ts';
import { SOLID_ENTITY_TYPES } from './entityTypes.ts';
import type { JumpEnvelope } from './jumpEnvelope.ts';

export interface Cell {
  readonly column: number;
  readonly row: number;
}

const PLAYER_HEIGHT_TILES = 2;
const MAX_DROP_TILES = 40;

const cellKey = (column: number, row: number): string => `${String(column)}:${String(row)}`;

const createSolidity = (level: LevelDefinition): ((column: number, row: number) => boolean) => {
  const blockCells = new Set(
    level.entities
      .filter((entity) => SOLID_ENTITY_TYPES.includes(entity.type))
      .map((entity) => cellKey(entity.column, entity.row)),
  );
  return (column, row) => isSolid(level, column, row) || blockCells.has(cellKey(column, row));
};

type Solidity = (column: number, row: number) => boolean;

const createWalls = (level: LevelDefinition): Solidity => {
  const solid = createSolidity(level);
  return (column, row) => solid(column, row) && !isOneWay(level, column, row);
};

const clearsBetween = (walls: Solidity, envelope: JumpEnvelope, from: Cell, to: Cell): boolean => {
  const step = to.column > from.column ? 1 : -1;
  const top = from.row - Math.floor(envelope.maxRiseTiles);
  const bottom = Math.max(from.row, to.row);
  for (let column = from.column + step; column !== to.column; column += step) {
    let open = false;
    for (let row = top; row <= bottom && !open; row += 1) {
      open = !walls(column, row) && !walls(column, row - 1);
    }
    if (!open) return false;
  }
  return true;
};

const isStandable = (
  solid: (column: number, row: number) => boolean,
  column: number,
  row: number,
): boolean => {
  if (!solid(column, row + 1)) return false;
  for (let offset = 0; offset < PLAYER_HEIGHT_TILES; offset += 1) {
    if (solid(column, row - offset)) return false;
  }
  return true;
};

export const findStandableCells = (level: LevelDefinition): Cell[] => {
  const solid = createSolidity(level);
  const cells: Cell[] = [];
  for (let row = 0; row < level.rows; row += 1) {
    for (let column = 0; column < level.columns; column += 1) {
      if (isStandable(solid, column, row)) cells.push({ column, row });
    }
  }
  return cells;
};

const canMove = (walls: Solidity, envelope: JumpEnvelope, from: Cell, to: Cell): boolean => {
  const rise = from.row - to.row;
  const distance = Math.abs(to.column - from.column);
  if (rise < -MAX_DROP_TILES) return false;
  if (rise <= 0 && distance <= 1) return true;
  return distance <= envelope.reachForRise(rise) && clearsBetween(walls, envelope, from, to);
};

export const reachableCells = (
  level: LevelDefinition,
  envelope: JumpEnvelope,
  start: Cell,
): Set<string> => {
  const standable = findStandableCells(level);
  const walls = createWalls(level);
  const visited = new Set<string>([cellKey(start.column, start.row)]);
  const queue: Cell[] = [start];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    for (const candidate of standable) {
      const key = cellKey(candidate.column, candidate.row);
      if (visited.has(key) || !canMove(walls, envelope, current, candidate)) continue;
      visited.add(key);
      queue.push(candidate);
    }
  }
  return visited;
};

const isTouchable = (reachable: Set<string>, envelope: JumpEnvelope, target: Cell): boolean => {
  for (let below = 0; below <= Math.ceil(envelope.maxRiseTiles) + 1; below += 1) {
    for (const offset of [-1, 0, 1]) {
      if (reachable.has(cellKey(target.column + offset, target.row + below))) return true;
    }
  }
  return false;
};

const cellsThatReach = (
  level: LevelDefinition,
  envelope: JumpEnvelope,
  target: Cell,
): Set<string> => {
  const standable = findStandableCells(level);
  const walls = createWalls(level);
  const done = new Set<string>();
  const queue: Cell[] = [];
  for (const cell of standable) {
    const below = cell.row - target.row;
    if (
      below >= 0 &&
      below <= Math.ceil(envelope.maxRiseTiles) + 1 &&
      Math.abs(cell.column - target.column) <= 1
    ) {
      done.add(cellKey(cell.column, cell.row));
      queue.push(cell);
    }
  }
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    for (const candidate of standable) {
      const key = cellKey(candidate.column, candidate.row);
      if (done.has(key) || !canMove(walls, envelope, candidate, current)) continue;
      done.add(key);
      queue.push(candidate);
    }
  }
  return done;
};

export const findSoftLocks = (
  level: LevelDefinition,
  envelope: JumpEnvelope,
  start: Cell,
  goal: Cell,
): Cell[] => {
  const escape = cellsThatReach(level, envelope, goal);
  return [...reachableCells(level, envelope, start)]
    .filter((key) => !escape.has(key))
    .map((key) => {
      const [column, row] = key.split(':').map(Number);
      return { column: column ?? 0, row: row ?? 0 };
    })
    .sort((left, right) => left.column - right.column || left.row - right.row);
};

export type LevelProblem = string;

const REWARD_TYPES: readonly string[] = ['gem', 'relic'];

export interface LogRun {
  readonly row: number;
  readonly first: number;
  readonly last: number;
}

export const findLogRuns = (level: LevelDefinition): LogRun[] => {
  const runs: LogRun[] = [];
  for (let row = 0; row < level.rows; row += 1) {
    let column = 0;
    while (column < level.columns) {
      if (!isOneWay(level, column, row)) {
        column += 1;
        continue;
      }
      const first = column;
      while (column < level.columns && isOneWay(level, column, row)) column += 1;
      runs.push({ row, first, last: column - 1 });
    }
  }
  return runs;
};

const hasReward = (level: LevelDefinition, run: LogRun): boolean =>
  level.entities.some(
    (entity) =>
      REWARD_TYPES.includes(entity.type) &&
      entity.column >= run.first &&
      entity.column <= run.last &&
      entity.row === run.row - 1,
  );

const describe = (entity: LevelEntity): string =>
  `${entity.type} #${String(entity.id)} at ${String(entity.column)},${String(entity.row)}`;

export const validateLevel = (level: LevelDefinition, envelope: JumpEnvelope): LevelProblem[] => {
  const problems: LevelProblem[] = [];
  const starts = entitiesOfType(level, 'playerStart');
  const goals = entitiesOfType(level, 'goal');
  if (starts.length !== 1)
    problems.push(`expected one playerStart, found ${String(starts.length)}`);
  if (goals.length !== 1) problems.push(`expected one goal, found ${String(goals.length)}`);
  for (const entity of level.entities) {
    if (isSolid(level, entity.column, entity.row))
      problems.push(`${describe(entity)} is inside solid terrain`);
  }
  const start = starts[0];
  if (start === undefined) return problems;
  const reachable = reachableCells(level, envelope, { column: start.column, row: start.row });
  for (const goal of goals) {
    if (!isTouchable(reachable, envelope, goal))
      problems.push(`${describe(goal)} is not reachable`);
  }
  const goal = goals[0];
  if (goal !== undefined) {
    for (const cell of findSoftLocks(level, envelope, start, goal))
      problems.push(
        `soft-lock: from ${String(cell.column)},${String(cell.row)} the goal can no longer be reached`,
      );
  }
  for (const run of findLogRuns(level)) {
    if (!hasReward(level, run))
      problems.push(
        `empty log: row ${String(run.row)} columns ${String(run.first)}-${String(run.last)} has no reward right above it`,
      );
  }
  for (const target of [
    ...entitiesOfType(level, 'relic'),
    ...entitiesOfType(level, 'gem'),
    ...entitiesOfType(level, 'checkpoint'),
  ]) {
    if (!isTouchable(reachable, envelope, target))
      problems.push(`${describe(target)} is not reachable`);
  }
  return problems;
};
