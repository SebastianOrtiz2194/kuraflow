import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** Pages can add to the layout around them. */
const SHARED = ['layout-content'];

/** The styles of a page stay when you go to the next one, so two files must not style the same class. */
it('each class is styled in one file', () => {
  const files = new Map<string, Set<string>>();
  for (const file of readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(name => name.endsWith('.css'))) {
    const css = readFileSync(`src/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, selectors] of css.matchAll(/([^{}]+)\{/g)) {
      for (const [, name] of selectors.matchAll(/(?:^|,)\s*\.([\w-]+)/g)) {
        files.set(name, (files.get(name) ?? new Set()).add(file));
      }
    }
  }

  const clashes = [...files].filter(([name, places]) => places.size > 1 && !SHARED.includes(name));
  expect(files.size).toBeGreaterThan(100);
  expect(clashes.map(([name, places]) => `${name}: ${[...places].join(', ')}`)).toEqual([]);
});
