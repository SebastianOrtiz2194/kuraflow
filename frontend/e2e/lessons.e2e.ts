import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

test('the lessons page shows what is done and what comes next', async ({ page }) => {
  await page.goto('/lessons');
  await expect(page.getByText('1 of 4 lessons done')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continue with wo' })).toHaveAttribute('href', '/lesson/wo');

  const grammar = page.getByRole('list', { name: 'Basic Sentence Structure' });
  await expect(grammar.getByRole('listitem').first()).toContainText('Done, 100%');
  await expect(grammar.locator('[aria-current="step"]')).toHaveAttribute('href', '/lesson/wo');
  await expect(page.getByRole('list', { name: 'First Words' }).getByRole('link')).toHaveCount(2);
});

test('the course and the level are still there after a lesson', async ({ page }) => {
  await page.goto('/lessons');
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'N4' }).click();
  await expect(page).toHaveURL(/\/lessons\?course=en&level=n4$/);

  await page.getByRole('link', { name: 'Start with te' }).click();
  await page.getByRole('button', { name: 'Leave the lesson' }).click();
  await expect(page.getByRole('button', { name: 'N4' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
});

test('a level without lessons says so', async ({ page }) => {
  await page.goto('/lessons?course=ja&level=n3');
  await expect(page.getByRole('heading', { name: 'No lessons yet' })).toBeVisible();
});

test('the old address of a level leads to the lessons', async ({ page }) => {
  await page.goto('/level/n5');
  await expect(page).toHaveURL(/\/lessons$/);
});
