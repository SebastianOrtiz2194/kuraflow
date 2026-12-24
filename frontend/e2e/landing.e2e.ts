import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

test('the page follows the language, and a new account starts with it', async ({ page, baseURL }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: /A train passes Mount Fuji/ })).toBeVisible();

  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('img', { name: /A ferry crosses Sydney Harbour/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'drinks', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Start learning' }).first().click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'A ferry crosses Sydney Harbour' })).toBeVisible();

  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
  await page.goto('/settings');
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
});

test('answering the question and turning the card gives the stamp', async ({ page }) => {
  await page.goto('/');
  const friday = page.getByRole('list', { name: 'The week' }).getByRole('listitem').nth(4);
  await expect(friday).toHaveText('Fri, today');

  await page.getByRole('button', { name: 'に', exact: true }).click();
  await expect(page.getByText('Not this one.')).toBeVisible();
  await page.getByRole('button', { name: 'Show the answer' }).click();
  await expect(page.getByText('to eat', { exact: true })).toBeVisible();
  await expect(friday).toHaveText('Fri, today');

  await page.getByRole('button', { name: 'を', exact: true }).click();
  await expect(page.getByText('Right.')).toBeVisible();
  await expect(friday).toHaveText('Fri, done');
  await expect(page.getByText('There it is.', { exact: false })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('signing in: a wrong password says so, and the right one opens the page that you wanted', async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await page.route('**/api/auth/login', async route => {
    const headers = { 'Access-Control-Allow-Origin': baseURL!, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const isRight = route.request().postDataJSON().password === 'correct horse';
    if (isRight) await signInAsHana(page, baseURL!);
    return route.fulfill({ status: isRight ? 200 : 401, headers, json: {} });
  });

  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Email').fill('hana@example.com');
  await page.getByLabel('Password', { exact: true }).fill('wrong horse');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('The email or the password is not right.');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByLabel('Password', { exact: true }).fill('correct horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/settings$/);
});
