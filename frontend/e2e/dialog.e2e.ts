import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
  await page.goto('/settings');
});

test('a dialog works with the keyboard and gives the focus back', async ({ page }) => {
  const edit = page.getByRole('button', { name: 'Edit' });
  await edit.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Set your daily goal' });
  await expect(dialog).toBeVisible();
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);

  await dialog.getByRole('radio', { name: /^50 XP/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('radio', { name: /100 XP/ })).toBeChecked();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(page.getByText('50 XP per day', { exact: true })).toBeVisible();
});

test('a click outside closes a dialog, and saving keeps the choice', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.mouse.click(5, 5);
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('radio', { name: /100 XP/ }).check();
  await page.getByRole('button', { name: 'Save goal' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('100 XP per day', { exact: true })).toBeVisible();
});
