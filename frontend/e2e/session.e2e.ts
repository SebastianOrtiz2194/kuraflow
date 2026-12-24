import { expect, test, type Page } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

const headers = (baseURL: string) => ({
  'access-control-allow-origin': baseURL,
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'content-type',
});

/** The browser still has its cookie, but the server closed the session: for example, after a new password. */
async function closeSessionOnServer(page: Page, baseURL: string) {
  await page.route('**/api/**', route => route.fulfill({ status: 401, headers: headers(baseURL) }));
  await page.route('**/api/auth/refresh', async route => {
    await page.context().clearCookies();
    await route.fulfill({ status: 401, headers: headers(baseURL) });
  });
  await page.context().addCookies([{ name: 'kf_session', value: '1', url: baseURL }]);
}

test('after signing in again, the page that you wanted has your data', async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await page.route('**/api/auth/login', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: headers(baseURL!) });
    await signInAsHana(page, baseURL!);
    return route.fulfill({ status: 200, headers: headers(baseURL!), json: {} });
  });

  await page.goto('/flashcards');
  await page.getByLabel('Email').fill('hana@example.com');
  await page.getByLabel('Password', { exact: true }).fill('correct horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/flashcards$/);
  await expect(page.getByRole('heading', { name: '1 card to review' })).toBeVisible();
});

test('a link to a new password works in a browser with an old session', async ({ page, baseURL }) => {
  await closeSessionOnServer(page, baseURL!);
  const refused = page.waitForResponse('**/api/auth/refresh');
  await page.goto('/reset-password#token=example');
  await refused;
  await expect(page.getByLabel('New password')).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password#token=example$/);
});

test('a page with your data still asks you to sign in when the session is over', async ({ page, baseURL }) => {
  await closeSessionOnServer(page, baseURL!);
  await page.goto('/lessons');
  await expect(page).toHaveURL(/\/login\?redirect=%2Flessons$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});
