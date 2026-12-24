import { expect, test, type Page } from '@playwright/test';
import type { LessonContentResponse } from '../src/lib/types';

const API = 'http://localhost:8080/api';

const press = (page: Page, name: RegExp) => page.getByRole('button', { name }).click();

async function answer(page: Page, step: LessonContentResponse, position: string) {
  await expect(page.getByText(position)).toBeVisible();
  switch (step.contentType) {
    case 'QUIZ_MCQ':
      await page.locator('label.choice').nth(step.body.correct).click();
      break;
    case 'QUIZ_FILLBLANK': {
      const gaps = page.getByRole('textbox');
      const parts = step.body.answer.split(' ... ');
      for (let i = 0; i < await gaps.count(); i++) await gaps.nth(i).fill(parts[i]);
      break;
    }
    case 'QUIZ_REORDER':
      for (const word of step.body.correct) {
        await page.getByRole('group', { name: 'Words' }).getByRole('button', { name: word, exact: true }).and(page.locator(':enabled')).first().click();
      }
      break;
    default:
      await press(page, /^(Continue|Finish lesson)$/);
      return;
  }
  await press(page, /^Check$/);
  await expect(page.getByText('That’s right')).toBeVisible();
  await press(page, /^(Continue|Finish lesson)$/);
}

/** All answers are right, because the test reads the lesson from the same API as the page. */
async function finishLesson(page: Page, before = '') {
  await page.waitForURL(url => url.pathname.startsWith('/lesson/') && url.pathname !== before);
  const path = new URL(page.url()).pathname;
  const response = await page.request.get(`${API}/content/lessons/${path.split('/').pop()}`);
  const steps: LessonContentResponse[] = (await response.json()).contents;
  steps.sort((a, b) => a.sortOrder - b.sortOrder);
  for (const [i, step] of steps.entries()) await answer(page, step, `Step ${i + 1} of ${steps.length}`);
  await expect(page.getByText(/^You earned \d+ XP$/)).toBeVisible();
  return path;
}

test('the first day: sign up, two lessons, XP, badges, quests, the leaderboard, and back again', async ({ page }) => {
  const email = `hana-${Date.now()}@example.com`;
  const password = `Long-enough-${Date.now()}`;

  await test.step('sign up', async () => {
    await page.goto('/register');
    await page.getByLabel('Name').fill('Hana Mori');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await press(page, /^Create account$/);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/, Hana$/);
  });

  await test.step('two lessons without a mistake', async () => {
    await page.getByRole('link', { name: 'Start lesson' }).click();
    const first = await finishLesson(page);
    await page.getByRole('link', { name: /^Next:/ }).click();
    await finishLesson(page, first);
  });

  await test.step('the XP goes through Kafka to the profile', async () => {
    await expect(async () => {
      await page.goto('/profile');
      await expect(page.getByRole('list', { name: 'Your numbers' })).toContainText('2 lessons done', { timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
    // The message about a new badge can still be on the screen, with the same name.
    for (const badge of ['Getting Started', 'Perfect 10']) {
      await expect(page.getByRole('listitem').filter({ hasText: badge })).toBeVisible();
    }
    await expect(page.getByRole('listitem').filter({ hasText: 'Finished 2 lessons' })).toBeVisible();
  });

  await test.step('a finished quest pays, and the leaderboard follows', async () => {
    await page.goto('/dashboard');
    const quest = page.getByRole('listitem').filter({ hasText: 'Finish 2 lessons' });
    const you = page.getByRole('listitem').filter({ hasText: /^\d+You/ });
    const xp = async () => Number((await you.innerText()).match(/([\d,]+) XP/)![1].replace(',', ''));
    await expect(quest.getByRole('button', { name: 'Claim 30 XP' })).toBeVisible();
    const before = await xp();
    await quest.getByRole('button').click();
    await expect(quest).toContainText('Claimed');
    await expect.poll(xp).toBe(before + 30);
  });

  await test.step('signing in again finds everything', async () => {
    await page.goto('/settings');
    await press(page, /^Sign out$/);
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await press(page, /^Sign in$/i);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('2 of 11 lessons done')).toBeVisible();
  });
});
