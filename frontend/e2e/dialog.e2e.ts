import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
  await page.goto('/settings');
});

test('a dialog works with the keyboard and gives the focus back', async ({ page }) => {
  const open = page.getByRole('button', { name: 'Reset settings' });
  await open.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Reset the settings?' });
  await expect(dialog).toBeVisible();
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test('a click outside closes a dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'Reset settings' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.getByRole('dialog')).toBeHidden();
});
