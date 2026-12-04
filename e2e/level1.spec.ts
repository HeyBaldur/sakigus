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
}

const LEVEL_TIMEOUT_MS = 150_000;

const parsed = parseTiledLevel(levelSource);
if (!parsed.ok) throw new Error(parsed.error);
const level = parsed.value;

const plan: AutopilotPlan = {
  tileSize: TILE_SIZE,
  columns: level.columns,
  rows: level.rows,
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
        enemy.x > probe.x - 20 && enemy.x - probe.x < 240 && Math.abs(enemy.y - probe.y) < 90,
    );
  };
  let airborneFrames = 0;
  (globalThis as { autopilot?: (probe: HeroProbe | undefined) => readonly string[] }).autopilot = (
    probe,
  ) => {
    if (probe?.state !== 'playing') return [];
    airborneFrames = probe.grounded ? 0 : airborneFrames + 1;
    const holdJump = !probe.grounded && airborneFrames < 30;
    const startJump = probe.grounded && obstacleAhead(probe);
    if (probe.x > 1300 && probe.x < 1800)
      console.log(
        'AP',
        Math.round(probe.x),
        Math.round(probe.y),
        probe.grounded,
        startJump,
        JSON.stringify(probe.enemies[0]),
      );
    return ['moveRight', 'run', ...(holdJump || startJump ? ['jump'] : [])];
  };
};

test('a scripted run completes world 1-1', async ({ page }) => {
  test.setTimeout(LEVEL_TIMEOUT_MS + 30_000);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (m) => {
    if (m.text().startsWith('AP')) console.log(m.text());
  });
  await page.goto('./?probe');
  await expect(page.locator('main[data-game-state="ready"]')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('main[data-screen="level"]')).toBeVisible();
  await expect(page.getByTestId('hud')).toBeVisible();

  await page.evaluate(installAutopilot, plan);

  const defeats: string[] = [];
  let previous: HeroProbe['state'] | undefined;
  const deadline = Date.now() + LEVEL_TIMEOUT_MS;
  while (Date.now() < deadline && !(await page.getByTestId('level-complete').isVisible())) {
    const probe = await page.evaluate(() => (globalThis as { heroProbe?: HeroProbe }).heroProbe);
    if (probe?.state === 'dying' && previous === 'playing')
      defeats.push(`${String(Math.round(probe.x))},${String(Math.round(probe.y))}`);
    previous = probe?.state;
    expect(
      await page.getByTestId('game-over').isVisible(),
      `defeated at ${defeats.join(' ')}`,
    ).toBe(false);
    await page.waitForTimeout(50);
  }
  await expect(
    page.getByTestId('level-complete'),
    `defeated at ${defeats.join(' ')}`,
  ).toBeVisible();
  await expect(page.getByTestId('game-over')).not.toBeVisible();
  expect(pageErrors).toEqual([]);
});
