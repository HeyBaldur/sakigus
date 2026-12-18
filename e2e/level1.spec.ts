import { expect, test } from '@playwright/test';
import levelSource from '../content/levels/w1-l1.json' with { type: 'json' };
import { TILE_SIZE, isSolid } from '../src/domain/level/LevelDefinition.ts';
import { parseTiledLevel } from '../src/domain/level/parseTiledLevel.ts';

interface HeroProbe {
  readonly x: number;
  readonly y: number;
  readonly grounded: boolean;
  readonly state: 'playing' | 'dying' | 'clearing';
  readonly enemies: readonly { readonly x: number; readonly y: number }[];
}

interface AutopilotPlan {
  readonly tileSize: number;
  readonly columns: number;
  readonly rows: number;
  readonly solid: readonly boolean[];
  readonly orbColumns: readonly number[];
}

const LEVEL_TIMEOUT_MS = 150_000;
const SCENE_TIMEOUT_MS = 30_000;

const parsed = parseTiledLevel(levelSource);
if (!parsed.ok) throw new Error(parsed.error);
const level = parsed.value;

const plan: AutopilotPlan = {
  tileSize: TILE_SIZE,
  columns: level.columns,
  rows: level.rows,
  orbColumns: level.entities
    .filter((entity) => entity.properties['contents'] === 'sparkOrb')
    .map((entity) => entity.column),
  solid: Array.from({ length: level.columns * level.rows }, (_, index) =>
    isSolid(level, index % level.columns, Math.floor(index / level.columns)),
  ),
};

const installAutopilot = (planned: AutopilotPlan): void => {
  const solidAt = (column: number, row: number): boolean =>
    column < 0 || column >= planned.columns
      ? true
      : row >= 0 && row < planned.rows && (planned.solid[row * planned.columns + column] ?? false);
  const hasFloor = (column: number): boolean =>
    Array.from({ length: planned.rows }, (_, row) => row).some((row) => solidAt(column, row));
  const obstacleAhead = (probe: HeroProbe): boolean => {
    const groundRow = Math.round(probe.y / planned.tileSize);
    const front = Math.floor((probe.x + 20) / planned.tileSize);
    for (const column of [front, front + 1]) {
      if (solidAt(column, groundRow - 1) || !hasFloor(column)) return true;
    }
    return probe.enemies.some(
      (enemy) =>
        enemy.x > probe.x - 20 && enemy.x - probe.x < 150 && Math.abs(enemy.y - probe.y) < 90,
    );
  };
  let airborneFrames = 0;
  let groundedFrames = 0;
  let stallX = 0;
  let stallFrames = 0;
  let backoffFrames = 0;
  let attackFrames = 0;
  (globalThis as { autopilot?: (probe: HeroProbe | undefined) => readonly string[] }).autopilot = (
    probe,
  ) => {
    if (probe?.state !== 'playing') return [];
    airborneFrames = probe.grounded ? 0 : airborneFrames + 1;
    groundedFrames = probe.grounded ? groundedFrames + 1 : 0;
    if (backoffFrames > 0) {
      backoffFrames -= 1;
      return ['moveLeft', 'run'];
    }
    stallFrames = Math.abs(probe.x - stallX) < 6 ? stallFrames + 1 : 0;
    if (stallFrames === 0) stallX = probe.x;
    if (stallFrames > 45) {
      stallFrames = 0;
      backoffFrames = 22;
      return ['moveLeft', 'run'];
    }
    const holdJump = !probe.grounded && airborneFrames < 30;
    const underOrb = planned.orbColumns.includes(Math.floor(probe.x / planned.tileSize));
    const startJump = groundedFrames > 2 && (obstacleAhead(probe) || underOrb);
    attackFrames += 1;
    const enemyInRange = probe.enemies.some(
      (enemy) => enemy.x > probe.x && enemy.x - probe.x < 420 && Math.abs(enemy.y - probe.y) < 90,
    );
    const attack = enemyInRange && attackFrames % 8 === 0 ? ['attack'] : [];
    return ['moveRight', 'run', ...attack, ...(holdJump || startJump ? ['jump'] : [])];
  };
};

test('a scripted run completes world 1-1', async ({ page }) => {
  test.setTimeout(LEVEL_TIMEOUT_MS + 30_000);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('./?probe');
  await expect(page.locator('main[data-game-state="ready"]')).toBeVisible({
    timeout: SCENE_TIMEOUT_MS,
  });
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('main[data-screen="level"]')).toBeVisible({
    timeout: SCENE_TIMEOUT_MS,
  });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: SCENE_TIMEOUT_MS });

  await page.evaluate(installAutopilot, plan);

  const defeats: string[] = [];
  let previous: HeroProbe['state'] | undefined;
  let last = 'none';
  const deadline = Date.now() + LEVEL_TIMEOUT_MS;
  while (Date.now() < deadline && !(await page.getByTestId('level-complete').isVisible())) {
    const probe = await page.evaluate(() => (globalThis as { heroProbe?: HeroProbe }).heroProbe);
    if (probe?.state === 'dying' && previous === 'playing')
      defeats.push(`${String(Math.round(probe.x))},${String(Math.round(probe.y))}`);
    previous = probe?.state;
    if (probe !== undefined)
      last = `${String(Math.round(probe.x))},${String(Math.round(probe.y))} ${probe.state}`;
    expect(
      await page.getByTestId('game-over').isVisible(),
      `defeated at ${defeats.join(' ')}`,
    ).toBe(false);
    await page.waitForTimeout(50);
  }
  await expect(
    page.getByTestId('level-complete'),
    `defeated at ${defeats.join(' ')}, last seen at ${last}`,
  ).toBeVisible();
  await expect(page.getByTestId('game-over')).not.toBeVisible();
  expect(pageErrors).toEqual([]);
});
