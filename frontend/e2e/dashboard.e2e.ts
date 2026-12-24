import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { profile, signInAsHana, useFakeApi } from './fakeApi';

const learnEnglish = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('kuraflow_learning_language', 'English (CEFR)'));

test.beforeEach(async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
});

test('the dashboard offers the first lesson that is not done', async ({ page }) => {
  await page.goto('/dashboard');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Good (morning|afternoon|evening), Hana$/);
  await expect(page.getByRole('heading', { name: 'を (wo) Particle' })).toBeVisible();
  const line = page.getByRole('region', { name: 'Lessons in JLPT N5' });
  await expect(line.getByRole('link')).toHaveText(['はwa, done', 'をwo, next lesson', '食Food, not started', '家Family, not started']);
  await expect(line.locator('[aria-current="step"]')).toHaveAttribute('href', '/lesson/wo');

  await page.getByRole('link', { name: 'Start lesson' }).click();
  await expect(page).toHaveURL(/\/lesson\/wo$/);
});

test('the dashboard shows the cards to review and your place this week', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: '1 card to review' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'You' })).toHaveText('2You340 XP');
});

test('the XP of a finished quest is claimed once, and the leaderboard follows', async ({ page }) => {
  await page.goto('/dashboard');
  const quest = page.getByRole('listitem').filter({ hasText: 'Get 100% in a lesson' });
  await expect(page.getByRole('listitem').filter({ hasText: 'Finish 2 lessons' })).toHaveText('Finish 2 lessons1 of 2+30 XP');

  const ranking = page.waitForRequest('**/leaderboard/weekly');
  await quest.getByRole('button', { name: 'Claim 50 XP' }).click();
  await ranking;
  await expect(quest).toHaveText('Get 100% in a lessonClaimed+50 XP');
  await expect(page.getByRole('button', { name: /^Claim/ })).toHaveCount(0);
});

test('two quests can be claimed one right after the other', async ({ page, baseURL }) => {
  const quest = { targetCount: 1, currentCount: 1, completed: true, claimed: false };
  await page.route('**/quests/daily', route => route.fulfill({
    headers: { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' },
    json: [{ ...quest, id: 'q1', title: 'Finish a lesson', xpReward: 30 }, { ...quest, id: 'q4', title: 'Get 100% in a lesson', xpReward: 50 }],
  }));
  let answerFirst = () => {};
  const firstAnswer = new Promise<void>(resolve => { answerFirst = resolve; });
  await page.route('**/quests/q1/claim', async route => {
    if (route.request().method() === 'POST') await firstAnswer;
    await route.fallback();
  });
  await page.goto('/dashboard');

  await page.getByRole('button', { name: 'Claim 30 XP' }).click();
  await page.getByRole('button', { name: 'Claim 50 XP' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Get 100% in a lesson' })).toContainText('Claimed');
  answerFirst();
  await expect(page.getByRole('listitem').filter({ hasText: 'Finish a lesson' })).toContainText('Claimed');
  await expect(page.getByRole('listitem').filter({ hasText: 'Get 100% in a lesson' })).toContainText('Claimed');
});

test('a claim that fails can be tried again', async ({ page }) => {
  await page.route('**/quests/q4/claim', route => route.abort(), { times: 1 });
  await page.goto('/dashboard');

  await page.getByRole('button', { name: 'Claim 50 XP' }).click();
  await expect(page.getByText('The XP is still waiting')).toBeVisible();
  await page.getByRole('button', { name: 'Claim 50 XP' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Get 100% in a lesson' })).toContainText('Claimed');
});

test('on a phone, the line has a mark at the next lesson and stops at the end of the list', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');

  await expect(page.getByRole('heading', { name: 'を (wo) Particle' })).toBeVisible();
  const track = await page.locator('.phone-route-track').boundingBox();
  const mark = await page.locator('[data-route="here"]').boundingBox();
  const list = await page.getByRole('region', { name: 'JLPT N5' }).boundingBox();
  expect(mark!.x + mark!.width / 2).toBeCloseTo(43, 0);
  expect(track!.y + track!.height).toBeCloseTo(list!.y + list!.height + 4, 0);
});

test('the English course goes to Sydney', async ({ page }) => {
  await learnEnglish(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Lessons in English N5' })).toBeVisible();
  await expect(page.locator('.wide-route')).toHaveClass(/in-sydney/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('link', { name: /6 day streak/ }).click();
  await expect(page.getByText(/^(Monday|Tuesday|The first d in Wednesday|Thursday|Friday|Saturday|Sunday)/).last()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('the stamp book knows studied days, the saved day and older months', async ({ page }) => {
  await page.goto('/streak');
  await expect(page.getByRole('heading', { name: '6 day streak' })).toBeVisible();

  const days = page.getByRole('list', { name: /stamps$/ });
  const today = new Date().getUTCDate();
  await expect(days.getByRole('listitem').nth(today - 1)).toHaveText(/studied$/);
  if (today > 2) await expect(days.getByRole('listitem').nth(today - 3)).toHaveText(/saved by a freeze$/);

  await expect(page.getByRole('button', { name: 'Month after' })).toBeDisabled();
  await page.getByRole('button', { name: 'Month before' }).click();
  await expect(page.getByRole('button', { name: 'Month after' })).toBeEnabled();
});

test('a streak freeze says what it costs before you pay', async ({ page }) => {
  await page.goto('/streak');
  await expect(page.getByText('1 freeze left')).toBeVisible();
  await page.getByRole('button', { name: 'Get a freeze' }).click();

  const dialog = page.getByRole('dialog', { name: 'Get a streak freeze?' });
  await expect(dialog).toContainText('you go from 340 XP to 240 XP');
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);

  const paid = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/streak/me/freeze'));
  await dialog.getByRole('button', { name: 'Pay 100 XP' }).click();
  await paid;
  await expect(dialog).toBeHidden();
  await expect(page.getByText('You have 2 freezes')).toBeVisible();
});

test('a freeze that fails can be tried again, and a lost answer is not paid twice', async ({ page }) => {
  let freezes = 1;
  await page.route('**/api/gamification/profile/me', async route => {
    const response = { ...profile, streakFreezes: freezes };
    await route.fulfill({ json: response, headers: { 'access-control-allow-origin': new URL(page.url()).origin, 'access-control-allow-credentials': 'true' } });
  });
  await page.route('**/streak/me/freeze', route => route.abort());
  await page.goto('/streak');
  await page.getByRole('button', { name: 'Get a freeze' }).click();
  await page.getByRole('button', { name: 'Pay 100 XP' }).click();
  await expect(page.getByText('You didn’t get a freeze')).toBeVisible();

  freezes = 2;
  await page.getByRole('button', { name: 'Pay 100 XP' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('2 freezes left')).toBeVisible();
});

test('a freeze can wait until there is enough XP', async ({ page }) => {
  await page.route('**/api/gamification/profile/me', route => route.fulfill({
    json: { ...profile, totalXp: 40 },
    headers: { 'access-control-allow-origin': new URL(page.url()).origin, 'access-control-allow-credentials': 'true' },
  }));
  await page.goto('/streak');
  await page.getByRole('button', { name: 'Get a freeze' }).click();
  await expect(page.getByRole('dialog')).toContainText('It costs 100 XP, and you have 40 XP');
  await expect(page.getByRole('button', { name: /^Pay/ })).toHaveCount(0);
});

test('the dashboard asks for each thing once', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', request => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/api/') && request.method() === 'GET') asked.push(pathname);
  });
  await page.goto('/dashboard');
  await expect(page.getByText('Daily quests')).toBeVisible();
  await expect(page.locator('.review-deck-word')).toBeVisible();

  expect(asked.filter((path, i) => asked.indexOf(path) !== i)).toEqual([]);
  expect(asked.length).toBeLessThan(10);
});

test('the dashboard says when the lessons do not load, and tries again', async ({ page }) => {
  await page.route('**/api/content/courses/*', route => route.abort(), { times: 1 });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Your lessons didn’t load' })).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'を (wo) Particle' })).toBeVisible();
});
