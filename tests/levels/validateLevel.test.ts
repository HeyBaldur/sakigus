import { describe, expect, it } from 'vitest';
import { createJumpEnvelope } from '../../src/domain/level/jumpEnvelope.ts';
import type { LevelDefinition, LevelEntity } from '../../src/domain/level/LevelDefinition.ts';
import { validateLevel } from '../../src/domain/level/validateLevel.ts';
import { MOVEMENT_TUNING } from '../../src/domain/player/movementTuning.values.ts';

const envelope = createJumpEnvelope(MOVEMENT_TUNING);

const buildLevel = (rows: readonly string[]): LevelDefinition => {
  const entities: LevelEntity[] = [];
  const terrain: number[] = [];
  rows.forEach((line, row) => {
    Array.from(line).forEach((symbol, column) => {
      terrain.push(symbol === '#' ? 1 : symbol === '=' ? 13 : 0);
      if (symbol === 'g')
        entities.push({ id: entities.length + 1, type: 'gem', column, row, properties: {} });
      if (symbol === 'S' || symbol === 'G')
        entities.push({
          id: entities.length + 1,
          type: symbol === 'S' ? 'playerStart' : 'goal',
          column,
          row,
          properties: {},
        });
    });
  });
  return {
    levelId: 'test',
    world: 1,
    nameKey: 'test',
    timeLimitSeconds: 300,
    columns: rows[0]?.length ?? 0,
    rows: rows.length,
    terrain,
    entities,
  };
};

describe('validateLevel soft-locks', () => {
  it('accepts a level where every reachable spot can still reach the goal', () => {
    const level = buildLevel([
      '..................',
      '..................',
      '.........##.......',
      '.......####.......',
      '.S...######.....G.',
      '##################',
    ]);
    expect(validateLevel(level, envelope)).toEqual([]);
  });

  it('reports a well the wizard can drop into but never climb out of', () => {
    const level = buildLevel([
      '..................',
      '.......#..#.......',
      '.......#..#.......',
      '.....###..#.......',
      '.S.#####..#.....G.',
      '##################',
    ]);
    const problems = validateLevel(level, envelope);
    expect(problems).toContain('soft-lock: from 8,4 the goal can no longer be reached');
    expect(problems).toContain('soft-lock: from 9,4 the goal can no longer be reached');
  });
});

describe('validateLevel log rewards', () => {
  it('accepts a log with a gem above it', () => {
    const level = buildLevel([
      '..................',
      '..................',
      '......gg..........',
      '......==..........',
      '.S..............G.',
      '##################',
    ]);
    expect(validateLevel(level, envelope)).toEqual([]);
  });

  it('reports a log whose gems float away from it', () => {
    const level = buildLevel([
      '..................',
      '......gg..........',
      '..................',
      '......==..........',
      '.S..............G.',
      '##################',
    ]);
    expect(validateLevel(level, envelope)).toContain(
      'empty log: row 3 columns 6-7 has no reward right above it',
    );
  });
});
