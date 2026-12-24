import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signInAsHana, useFakeApi } from './fakeApi';

const publicPages = ['/', '/login', '/register', '/forgot-password', '/reset-password?token=example'];
const signedInPages = ['/dashboard', '/streak', '/lessons', '/level/n5', '/lesson/wo', '/flashcards', '/flashcards/review', '/leaderboard', '/profile', '/settings'];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });

    for (const path of [...publicPages, ...signedInPages]) {
      test(`${path} has no accessibility errors`, async ({ page, baseURL }) => {
        await useFakeApi(page, baseURL!);
        if (signedInPages.includes(path)) await signInAsHana(page, baseURL!);

        await page.goto(path);
        await expect(page.getByRole('heading').first()).toBeVisible();
        await page.waitForLoadState('networkidle');

        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 844 });

          const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
          const found = violations.flatMap(rule => rule.nodes.map(node => `${rule.id}: ${node.target.join(' ')}`));
          expect.soft(found, `${width} px wide`).toEqual([]);

          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect.soft(overflow, `${width} px wide: the page scrolls sideways`).toBeLessThanOrEqual(0);
        }
      });
    }
  });
}
