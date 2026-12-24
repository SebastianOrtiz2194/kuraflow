import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

const isReview = (cardId: string) => (request: { url(): string; method(): string }) =>
  request.method() === 'POST' && request.url().endsWith(`/srs/cards/${cardId}/review`);

async function hasNoAccessibilityErrors(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.flatMap(rule => rule.nodes.map(node => `${rule.id}: ${node.target.join(' ')}`))).toEqual([]);
}

test('the review opens from the dashboard and shows the word again with its answer', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Review cards' }).click();
  await expect(page).toHaveURL(/\/flashcards\/review$/);
  await expect(page.getByText('Card 1 of 1')).toBeVisible();
  await expect(page.getByText('みず')).toBeHidden();

  await page.getByRole('button', { name: 'Show the answer' }).click();
  const answer = page.getByRole('group', { name: 'Answer' });
  await expect(answer).toBeFocused();
  await expect(answer).toContainText('みず');
  await expect(answer).toContainText('water');
  await expect(page.getByText('水', { exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'How well did you know it?' }).getByRole('button'))
    .toHaveText(['1AgainTomorrow', '2HardIn 6 days', '3GoodIn 6 days', '4EasyIn 8 days']);
  await hasNoAccessibilityErrors(page);

  const review = page.waitForRequest(isReview('card-1'));
  await page.getByRole('button', { name: /^Good/ }).click();
  expect((await review).postDataJSON()).toEqual({ quality: 4 });
  await expect(page.getByRole('heading', { name: 'Review done' })).toBeVisible();
  await expect(page.getByText('You reviewed 1 card. You knew all of them.')).toBeVisible();
  await hasNoAccessibilityErrors(page);
});

test('a deck works with the keyboard and offers to save again what was not saved', async ({ page }) => {
  await page.route('**/srs/cards/card-2/review', route => route.abort(), { times: 1 });
  await page.goto('/flashcards');
  await page.getByRole('link', { name: /First Words/ }).click();

  await expect(page.getByText('Card 1 of 2')).toBeVisible();
  for (const key of ['Space', '4']) await page.keyboard.press(key);
  await expect(page.getByText('Card 2 of 2')).toBeVisible();
  for (const key of ['Enter', '1']) await page.keyboard.press(key);

  await expect(page.getByText('You knew 1, and 1 will come back tomorrow.')).toBeVisible();
  await expect(page.getByText('1 card not saved.')).toBeVisible();
  const review = page.waitForRequest(isReview('card-2'));
  await page.getByRole('button', { name: 'Save again' }).click();
  expect((await review).postDataJSON()).toEqual({ quality: 1 });
  await expect(page.getByText('not saved')).toBeHidden();
});

test('the next round waits until the last review is saved', async ({ page }) => {
  let save = () => {};
  const saving = new Promise<void>(resolve => { save = resolve; });
  await page.route('**/srs/cards/card-1/review', async route => {
    if (route.request().method() === 'POST') await saving;
    await route.fallback();
  });
  await page.goto('/flashcards/review');
  await page.getByRole('button', { name: 'Show the answer' }).click();
  await page.getByRole('button', { name: /^Good/ }).click();

  await page.getByRole('button', { name: 'More cards' }).click();
  await expect(page.getByRole('button', { name: 'More cards' })).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Review done' })).toBeVisible();
  save();
  await expect(page.getByText('Card 1 of 1')).toBeVisible();
});

test('you can look at the decks of another level and course', async ({ page }) => {
  await page.goto('/flashcards');
  await expect(page.getByRole('heading', { name: '1 card to review' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Particles/ })).toBeVisible();

  await page.getByRole('button', { name: 'N3' }).click();
  await expect(page.getByRole('button', { name: 'N3' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'No decks yet' })).toBeVisible();

  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('button', { name: 'N5' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: /Particles/ })).toBeVisible();
});
