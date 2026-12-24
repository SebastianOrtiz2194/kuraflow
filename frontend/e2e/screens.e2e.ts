import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

/** The pictures are 2560 × 528, and those of the train 760 × 380. */
const PICTURE = 2560 / 528;
const TRAIN = 760 / 380;

const SCREENS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 940 },
  { width: 2560, height: 1300 },
  { width: 3440, height: 1300 },
];

for (const viewport of SCREENS) {
  test(`the pictures keep their shape at ${viewport.width} × ${viewport.height}`, async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize(viewport);
    await useFakeApi(page, baseURL!);

    for (const path of ['/', '/login', '/dashboard']) {
      if (path === '/dashboard') await signInAsHana(page, baseURL!);
      await page.goto(path);

      const picture = page.locator('.route-picture');
      await expect(picture).toHaveCSS('background-size', 'auto 100%');
      const { width, height } = (await picture.boundingBox())!;
      const isFromEdgeToEdge = height * PICTURE > width - 1;
      expect(isFromEdgeToEdge, path).toBe(viewport.width < 3000);

      const train = (await page.locator('.route-vehicle').boundingBox())!;
      expect(train.width / train.height, path).toBeCloseTo(TRAIN, 1);

      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways, path).toBe(0);
    }
  });
}

test('everything is bigger on a big screen, and the menu is still as high as the window', async ({ page, baseURL }) => {
  await useFakeApi(page, baseURL!);
  await signInAsHana(page, baseURL!);
  await page.goto('/dashboard');
  const button = page.getByRole('link', { name: 'Start lesson' });

  await page.setViewportSize({ width: 1440, height: 900 });
  const small = (await button.boundingBox())!;
  await page.setViewportSize({ width: 2560, height: 1300 });
  const big = (await button.boundingBox())!;

  expect(big.height / small.height).toBeCloseTo(1.3, 1);
  expect((await page.locator('.sidebar').boundingBox())!.height).toBeCloseTo(1300, 0);
});

test('the picture makes room for a long form', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 940 });
  await page.goto('/register');
  await expect(page.locator('.route-line').first()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeInViewport();
});
