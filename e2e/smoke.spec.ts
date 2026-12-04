import { expect, test } from '@playwright/test';

test.describe('smoke test', () => {
  test('boots a single game canvas and reaches the ready state', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('./');

    await expect(page.locator('main[data-game-state="ready"]')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(1);
    await expect(page).toHaveTitle('Climb the Ladder');
    expect(pageErrors).toEqual([]);
  });

  test('switches the interface language to Spanish', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('es');
    await expect(
      page.getByText('Un plataformas clásico de desplazamiento lateral por un bosque encantado.'),
    ).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Idioma' })).toBeVisible();
  });
});
