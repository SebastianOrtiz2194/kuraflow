import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

const PAGE_LIGHT = 'rgb(247, 240, 227)';
const PAGE_DARK = 'rgb(35, 30, 27)';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

test('the theme is set before anything is painted', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      (window as unknown as { themeAtFirstPaint?: string }).themeAtFirstPaint = document.documentElement.dataset.theme;
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });

  await page.goto('/settings');

  expect(await page.evaluate(() => (window as unknown as { themeAtFirstPaint?: string }).themeAtFirstPaint)).toBe('dark');
  await expect(page.locator('body')).toHaveCSS('background-color', PAGE_DARK);
});

test('a chosen theme stays after a reload, and Auto follows the device again', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings');
  await expect(page.locator('body')).toHaveCSS('background-color', PAGE_LIGHT);

  await page.getByRole('button', { name: 'Dark', exact: false }).last().click();
  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', PAGE_DARK);

  await page.getByRole('button', { name: 'Auto' }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', PAGE_LIGHT);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('body')).toHaveCSS('background-color', PAGE_DARK);
});
