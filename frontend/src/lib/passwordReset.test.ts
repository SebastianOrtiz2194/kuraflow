import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestPasswordReset, resetPassword, resetTokenFromHash } from './passwordReset';

function answerWith(status: number) {
  const fetchMock = vi.fn(async () => new Response(null, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('resetTokenFromHash', () => {
  it('reads the token from the link in the email', () => {
    expect(resetTokenFromHash('#token=abc_DEF-123')).toBe('abc_DEF-123');
  });

  it('gives null when the link has no token', () => {
    expect(resetTokenFromHash('')).toBeNull();
    expect(resetTokenFromHash('#token=')).toBeNull();
    expect(resetTokenFromHash('#other=1')).toBeNull();
  });
});

describe('requestPasswordReset', () => {
  it('really asks the server for the email', async () => {
    const fetchMock = answerWith(202);

    expect(await requestPasswordReset('hana@kuraflow.com')).toBe('ok');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/auth/forgot-password',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'hana@kuraflow.com' }) }),
    );
  });

  it('tells too many attempts apart from other errors', async () => {
    answerWith(429);
    expect(await requestPasswordReset('hana@kuraflow.com')).toBe('too-many');
    answerWith(500);
    expect(await requestPasswordReset('hana@kuraflow.com')).toBe('error');
  });

  it('gives an error when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('network'))));
    expect(await requestPasswordReset('hana@kuraflow.com')).toBe('error');
  });
});

describe('resetPassword', () => {
  it('sends the token and the new password', async () => {
    const fetchMock = answerWith(204);

    expect(await resetPassword('abc', 'new-password')).toBe('ok');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/auth/reset-password',
      expect.objectContaining({ body: JSON.stringify({ token: 'abc', password: 'new-password' }) }),
    );
  });

  it('says when the link is used or expired', async () => {
    answerWith(400);
    expect(await resetPassword('abc', 'new-password')).toBe('invalid-link');
  });
});
