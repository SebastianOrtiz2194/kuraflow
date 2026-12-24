import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

async function hasNoAccessibilityErrors(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.flatMap(rule => rule.nodes.map(node => `${rule.id}: ${node.target.join(' ')}`))).toEqual([]);
}

/** Past the explanation and the example. */
async function openExercises(page: Page, lesson = 'wo') {
  await page.goto(`/lesson/${lesson}`);
  await press(page, 'Continue');
  await press(page, 'Continue');
}

test('a lesson with the mouse: a mistake shows the right answer, and the score is saved', async ({ page }) => {
  await openExercises(page);

  await expect(page.getByRole('button', { name: 'Check' })).toBeDisabled();
  await page.getByText('は', { exact: true }).click();
  await press(page, 'Check');
  await expect(page.getByText('The answer is “を”')).toBeVisible();
  await expect(page.getByText('Bread is what you eat.')).toBeVisible();
  await expect(page.getByRole('radio', { name: /^を.*right answer$/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^は.*your answer$/ })).toBeChecked();
  await hasNoAccessibilityErrors(page);
  await press(page, 'Continue');

  await page.getByRole('textbox', { name: 'The missing word' }).fill('Doesn’t');
  await press(page, 'Check');
  await expect(page.getByText('That’s right')).toBeVisible();
  await press(page, 'Continue');

  await page.getByRole('button', { name: '水' }).click();
  await page.getByRole('button', { name: 'を', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Check' })).toBeDisabled();
  await page.getByRole('button', { name: '飲みます' }).click();
  await hasNoAccessibilityErrors(page);
  await press(page, 'Check');
  await expect(page.getByText('That’s right')).toBeVisible();

  const saved = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/progress/lessons/wo'));
  await press(page, 'Finish lesson');
  expect((await saved).postDataJSON()).toEqual({ score: 67, seconds: expect.any(Number) });
  await expect(page.getByRole('heading', { name: 'Lesson done' })).toBeVisible();
  await expect(page.getByText('2 of 3 answers were right.')).toBeVisible();
  await expect(page.getByText('You earned 20 XP')).toBeVisible();
  await hasNoAccessibilityErrors(page);
});

test('a lesson with only the keyboard, and on to the next one', async ({ page }) => {
  await page.goto('/lesson/wa');
  await expect(page.getByRole('heading', { name: 'What を does' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await page.keyboard.press('Enter');

  await page.keyboard.press('2');
  await expect(page.getByRole('radio', { name: 'を' })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByText('That’s right')).toBeVisible();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('textbox')).toBeFocused();
  await page.keyboard.type('does not');
  await page.keyboard.press('Enter');
  await expect(page.getByText('That’s right')).toBeVisible();
  await page.keyboard.press('Enter');

  await expect(page.getByText('Step 5 of 5')).toBeVisible();
  for (const key of ['1', 'Backspace', '2', '1', '3', 'Enter']) await page.keyboard.press(key);
  await expect(page.getByText('That’s right')).toBeVisible();
  await page.keyboard.press('Enter');

  await expect(page.getByText('All 3 answers were right.')).toBeVisible();
  await page.getByRole('link', { name: 'Next: を (wo) Particle' }).click();
  await expect(page).toHaveURL(/\/lesson\/wo$/);
  await expect(page.getByText('Step 1 of 5')).toBeVisible();
});

test('the lesson says when the progress is not saved, and saves it again', async ({ page }) => {
  await page.route('**/api/progress/lessons/*', route => route.abort(), { times: 1 });
  await openExercises(page);
  await page.keyboard.press('b');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type("doesn't");
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  for (const key of ['2', '1', '3', 'Enter', 'Enter']) await page.keyboard.press(key);

  await expect(page.getByText('Your progress isn’t saved.')).toBeVisible();
  await press(page, 'Save again');
  await expect(page.getByText('You earned 20 XP')).toBeVisible();

  await press(page, 'Practise again');
  await expect(page.getByText('Step 1 of 5')).toBeVisible();
});

test('leaving a lesson goes back to where you were', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Start lesson' }).click();
  await press(page, 'Leave the lesson');
  await expect(page).toHaveURL(/\/dashboard$/);
});
