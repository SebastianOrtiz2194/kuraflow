import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

test('the leaderboard shows the first three, everybody else and you', async ({ page }) => {
  await page.goto('/leaderboard');
  const podium = page.getByRole('list', { name: 'First three' }).getByRole('listitem');
  await expect(podium).toHaveCount(3);
  await expect(podium.nth(0)).toContainText('Kenji Abe');
  await expect(podium.nth(1)).toContainText('You340 XP');
  await expect(podium.nth(1).getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Everybody else' })).toContainText('Tom Reed');
});

test('without a connection, the leaderboard says so', async ({ page, context }) => {
  await page.goto('/leaderboard');
  await expect(page.getByRole('list', { name: 'First three' })).toBeVisible();
  await page.route('**/leaderboard/alltime', route => route.abort());
  await context.setOffline(true);
  await page.getByText('All time', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('you can follow and unfollow from the leaderboard', async ({ page }) => {
  await page.goto('/leaderboard');
  await expect(page.getByRole('button', { name: 'Following Ana Ruiz' })).toHaveAttribute('aria-pressed', 'true');

  const follow = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/users/me/following/user-2'));
  await page.getByRole('button', { name: 'Follow Kenji Abe' }).click();
  await follow;
  await expect(page.getByRole('button', { name: 'Following Kenji Abe' })).toBeEnabled();

  const unfollow = page.waitForRequest(request => request.method() === 'DELETE' && request.url().endsWith('/users/me/following/user-3'));
  await page.getByRole('button', { name: 'Following Ana Ruiz' }).click();
  await unfollow;
  await expect(page.getByRole('button', { name: 'Follow Ana Ruiz' })).toHaveAttribute('aria-pressed', 'false');
});

test('a follow that fails goes back and says so', async ({ page }) => {
  await page.route('**/api/users/me/following/*', route => route.abort());
  await page.goto('/leaderboard');
  await page.getByRole('button', { name: 'Follow Kenji Abe' }).click();
  await expect(page.getByText('Kenji Abe was not followed')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Follow Kenji Abe' })).toHaveAttribute('aria-pressed', 'false');
});

test('friends can be found by name', async ({ page }) => {
  await page.goto('/leaderboard');
  await page.getByRole('button', { name: 'Friends' }).click();
  await expect(page.getByRole('heading', { name: 'Learn with friends' })).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Find people by name' });
  await search.fill('e');
  const people = page.getByRole('list', { name: 'People' });
  await expect(people.getByRole('listitem')).toHaveText([/Kenji Abe/, /Tom Reed/]);
  await search.fill('hana');
  await expect(page.getByText('Nobody is called “hana”.')).toBeVisible();
  await search.fill('tom');
  await people.getByRole('button', { name: 'Follow Tom Reed' }).click();
  await expect(people.getByRole('button', { name: 'Following Tom Reed' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('the profile shows the study days of the year, and how well you know your cards', async ({ page }) => {
  await page.goto('/profile');
  const year = page.getByRole('region', { name: 'Study days' });
  await expect(year.getByRole('img')).toHaveAccessibleName('7 study days in the last year');
  const size = await year.boundingBox();
  await year.locator('[data-week][data-level="2"]').last().hover();
  await expect(year.getByText('20 XP', { exact: true })).toBeVisible();
  expect(await year.boundingBox()).toEqual(size);

  await year.getByText('See each month').click();
  await expect(year.getByRole('row').nth(1)).toContainText(new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }));

  const cards = page.getByRole('region', { name: 'Your flashcards' });
  await expect(cards.getByRole('listitem')).toHaveText([/^8New to you/, /^11Getting there/, /^5Known well/]);
  await expect(cards.getByRole('link', { name: '1 card to review now' })).toHaveAttribute('href', '/flashcards/review');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('the profile puts the same things of a day in one line', async ({ page }) => {
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Hana Mori' })).toBeVisible();
  await expect(page.getByText('2 followers, 1 following')).toBeVisible();
  await expect(page.getByText('First Steps')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Reviewed 2 flashcards' })).toContainText('10 XP');
  await page.getByRole('link', { name: '6 day streak' }).click();
  await expect(page).toHaveURL(/\/streak$/);
});
