import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

test('search opens with Ctrl+K and works with the keyboard', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');

  const search = page.getByRole('combobox', { name: 'Search lessons and flashcards' });
  await expect(search).toBeFocused();
  await search.fill('particle');
  await expect(page.getByRole('option')).not.toHaveCount(0);
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);

  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/lesson\//);
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('search says when it finds nothing', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Search/ }).click();
  await page.getByRole('combobox').fill('zzz');
  await expect(page.getByText('Nothing for “zzz”')).toBeVisible();
});

test('on a phone, the bar shows the open page and the settings are one tap from the profile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/lessons');
  const bar = page.getByRole('navigation', { name: 'Main' });
  await expect(bar.getByRole('link')).toHaveText(['Lessons', /^Flashcards/, 'Dashboard', 'Leaderboard', /^Profile1 new notifications$/]);
  await expect(bar.getByRole('link', { name: 'Lessons' })).toHaveAttribute('aria-current', 'page');

  await bar.getByRole('link', { name: 'Profile' }).click();
  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings$/);
});

test('the notifications open from the menu, and are not new after that', async ({ page }) => {
  await page.goto('/settings');
  const read = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/users/notifications/read'));
  await page.getByRole('button', { name: 'Notifications (1 new)' }).click();
  const list = page.getByRole('dialog', { name: 'Notifications' }).getByRole('listitem');
  await expect(list).toHaveText([/^Kenji Abe follows you.*NewToday$/, /New badge: First Steps/]);
  await read;
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);
});

test('news that came since the last look are new when the list opens again', async ({ page }) => {
  await page.goto('/settings');
  const open = page.getByRole('button', { name: /^Notifications/ });
  const read = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/users/notifications/read'));
  await open.click();
  await read;
  await page.keyboard.press('Escape');

  const order: string[] = [];
  page.on('response', response => {
    if (response.url().endsWith('/users/notifications')) order.push('list');
  });
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().endsWith('/users/notifications/read')) order.push('read');
  });
  await open.click();
  await expect.poll(() => order).toEqual(['list', 'read']);
});

test('on a phone, the notifications are one tap from the profile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/profile');
  await page.getByRole('main').getByRole('button', { name: 'Notifications (1 new)' }).click();
  await expect(page.getByText('Kenji Abe follows you')).toBeVisible();
});

test('an address with nothing says so and leads back', async ({ page }) => {
  const response = await page.goto('/lesons');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'There is nothing here' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const back = page.getByRole('link', { name: 'Go to the dashboard' });
  // The styles of buttons have to come with this page, too.
  await expect(back).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await back.click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('the first Tab offers to skip the menu', async ({ page }) => {
  await page.goto('/settings');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to the content' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});
