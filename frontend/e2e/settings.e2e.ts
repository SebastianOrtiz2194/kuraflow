import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi, user } from './fakeApi';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
  await page.goto('/settings');
});

test('the course and the goal are saved at once and change the dashboard', async ({ page }) => {
  await expect(page.getByRole('radio', { name: 'Japanese' })).toBeChecked();
  await page.getByRole('radio', { name: 'Japanese' }).press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
  await page.getByText('100 XP').click();
  await expect(page.getByRole('radio', { name: /^100 XP/ })).toBeChecked();

  await page.reload();
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
  await page.goto('/dashboard');
  await expect(page.getByText('Earn 100 XP')).toBeVisible();
});

test('the settings come from the account, and go back to it', async ({ page }) => {
  await page.route('**/api/users/me', route => route.fulfill({
    json: { ...user, settings: { course: 'en', dailyGoal: 100, sounds: false, theme: 'dark', reminderEmails: true } },
    headers: { 'access-control-allow-origin': new URL(page.url()).origin, 'access-control-allow-credentials': 'true' },
  }));
  await page.reload();
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
  await expect(page.getByRole('radio', { name: /^100 XP/ })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/users/me/settings'));
  await page.getByRole('switch', { name: 'Reminder emails' }).click();
  expect((await saved).postDataJSON()).toEqual({ course: 'en', dailyGoal: 100, sounds: false, theme: 'dark', reminderEmails: false });
});

test('a change without a connection stays in this browser and says so', async ({ page }) => {
  await page.route('**/api/users/me/settings', route => route.abort());
  await page.getByText('150 XP').click();
  await expect(page.getByText('Saved only in this browser')).toBeVisible();
  await expect(page.getByRole('radio', { name: /^150 XP/ })).toBeChecked();
});

test.describe('in another country', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('the account learns where the day of the learner starts', async ({ page }) => {
    const saved = page.waitForRequest(request => request.method() === 'PATCH' && request.url().endsWith('/users/me'));
    await page.reload();
    expect((await saved).postDataJSON()).toEqual({ timezone: 'America/New_York' });
  });
});

test('sounds can be turned off with the keyboard, and stay off', async ({ page }) => {
  const sounds = page.getByRole('switch', { name: 'Sounds' });
  await expect(sounds).toBeChecked();
  await sounds.press('Space');
  await expect(sounds).not.toBeChecked();
  await page.reload();
  await expect(sounds).not.toBeChecked();
});

test('blocked notifications stay off and say why', async ({ page }) => {
  await page.evaluate(() => {
    Notification.requestPermission = async () => 'denied';
    if (!('PushManager' in window)) Object.assign(window, { PushManager: class {} });
  });
  const notifications = page.getByRole('switch', { name: 'Notifications' });
  await notifications.click();
  await expect(page.getByText('This browser blocks them.', { exact: false })).toBeVisible();
  await expect(notifications).not.toBeChecked();
});

test('reset asks first, and then puts everything back', async ({ page }) => {
  await page.getByText('150 XP').click();
  await page.getByRole('button', { name: 'Dark' }).click();
  await page.getByRole('switch', { name: 'Sounds' }).click();

  await page.getByRole('button', { name: 'Reset settings' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('radio', { name: /^150 XP/ })).toBeChecked();

  await page.getByRole('button', { name: 'Reset settings' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset settings' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('radio', { name: /^50 XP/ })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('switch', { name: 'Sounds' })).toBeChecked();
});
