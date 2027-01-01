import { test, expect } from '@playwright/test';
test('web renders real API readiness through same-origin route', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'A connected campus. Built on trust.' }),
  ).toBeVisible();
  await expect(page.getByText('Express API', { exact: true })).toBeVisible();
  await expect(page.getByText('Request verified:', { exact: false })).toBeVisible();
  const postgresql = page.locator('article').filter({ hasText: 'PostgreSQL' });
  await expect(
    postgresql.getByText(process.env.DATABASE_URL ? 'Connected' : 'Unavailable', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.getByText('Last checked at', { exact: false })).toBeVisible();
});
test('theme toggle persists and mobile navigation works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const btn = page.getByRole('button', { name: /Switch to (dark|light) theme/ });
  await expect(btn).toBeVisible();
  await btn.click();
  const dark = await page.locator('html').evaluate((el) => el.classList.contains('dark'));
  await page.reload();
  await expect
    .poll(() => page.locator('html').evaluate((el) => el.classList.contains('dark')))
    .toBe(dark);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'System architecture' }).click();
  await expect(page.getByRole('heading', { name: 'System architecture' })).toBeVisible();
  await expect(page.locator('aside')).not.toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
