import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy } from './contentSecurityPolicy';

describe('contentSecurityPolicy', () => {
  it('runs only the scripts with the nonce', () => {
    const scripts = contentSecurityPolicy('abc', false).split('; ').find(rule => rule.startsWith('script-src'));

    expect(scripts).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
  });

  it('lets the page call the API and nothing else', () => {
    expect(contentSecurityPolicy('abc', false)).toContain("connect-src 'self' http://localhost:8080;");
  });
});
