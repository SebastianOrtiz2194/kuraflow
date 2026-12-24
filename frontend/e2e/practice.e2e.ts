import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

/** Only the first answer is wrong. */
async function answerAll(page: Page) {
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.getByText('The answer is “を”')).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.type("doesn't");
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  for (const key of ['2', '1', '3', 'Enter']) await page.keyboard.press(key);
}

test('the practice has the exercises of finished lessons, and counts as a day of study', async ({ page }) => {
  await page.goto('/lessons');
  await page.getByRole('link', { name: 'Practise', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
  await expect(page.getByText('Step 1 of 3')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const saved = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/progress/practice'));
  await answerAll(page);
  await page.getByRole('button', { name: 'See the result' }).click();
  await saved;
  await expect(page.getByRole('heading', { name: '2 of 3 right' })).toBeVisible();
  await expect(page.getByText('Today counts for your streak')).toBeVisible();

  await page.getByRole('button', { name: 'Another round' }).click();
  await expect(page.getByText('Step 1 of 3')).toBeVisible();
});

test('a practice that is not saved can be saved again', async ({ page }) => {
  await page.route('**/api/progress/practice', route => route.abort(), { times: 1 });
  await page.goto('/practice');
  await expect(page.getByText('Step 1 of 3')).toBeVisible();
  await answerAll(page);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Your practice isn’t saved')).toBeVisible();
  await page.getByRole('button', { name: 'Save again' }).click();
  await expect(page.getByText('Today counts for your streak')).toBeVisible();
});

test('without a finished lesson there is nothing to practise yet', async ({ page }) => {
  await page.route('**/api/progress', route => route.fulfill({
    json: [],
    headers: { 'access-control-allow-origin': new URL(page.url()).origin, 'access-control-allow-credentials': 'true' },
  }));
  await page.goto('/practice');
  await expect(page.getByRole('heading', { name: 'Nothing to practise yet' })).toBeVisible();
});
