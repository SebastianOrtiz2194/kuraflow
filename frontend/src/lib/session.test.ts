import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, pageAfterSignIn, signOut } from './session';

const API = 'http://localhost:8080/api';
const nowInSeconds = () => Math.floor(Date.now() / 1000);

let cookie: string;
let calls: string[];
let accessValid: boolean;
let refreshStatus: number;
const assign = vi.fn();

function signedIn(expiresIn: number) {
  cookie = `theme=dark; kf_session=${nowInSeconds() + expiresIn}`;
}

beforeEach(() => {
  calls = [];
  accessValid = true;
  refreshStatus = 200;
  assign.mockClear();
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('document', { get cookie() { return cookie; } });
  vi.stubGlobal('window', { location: { pathname: '/lessons', search: '?level=2', assign } });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    calls.push(url.replace(API, ''));
    if (!url.endsWith('/auth/refresh')) return new Response(null, { status: accessValid ? 200 : 401 });
    await Promise.resolve();
    if (refreshStatus === 200) {
      accessValid = true;
      signedIn(901);
    }
    return new Response(null, { status: refreshStatus });
  }));
});

afterEach(() => vi.unstubAllGlobals());

describe('apiFetch', () => {
  it('sends the request once while the token is valid', async () => {
    signedIn(600);

    expect((await apiFetch(`${API}/progress`)).status).toBe(200);
    expect(calls).toEqual(['/progress']);
  });

  it('renews an expired token before the request', async () => {
    signedIn(-5);
    accessValid = false;

    expect((await apiFetch(`${API}/progress`)).status).toBe(200);
    expect(calls).toEqual(['/auth/refresh', '/progress']);
  });

  it('renews and tries again when the server refuses the token', async () => {
    signedIn(600);
    accessValid = false;

    expect((await apiFetch(`${API}/progress`)).status).toBe(200);
    expect(calls).toEqual(['/progress', '/auth/refresh', '/progress']);
  });

  it('renews once for several requests at the same time', async () => {
    signedIn(-5);
    accessValid = false;

    await Promise.all([apiFetch(`${API}/progress`), apiFetch(`${API}/users/me`), apiFetch(`${API}/progress/srs/stats`)]);

    expect(calls.filter(url => url === '/auth/refresh')).toHaveLength(1);
  });

  it('goes to the login page when the session is over', async () => {
    signedIn(-5);
    refreshStatus = 401;

    await expect(apiFetch(`${API}/progress`)).rejects.toThrow('session has ended');
    expect(assign).toHaveBeenCalledWith('/login?redirect=%2Flessons%3Flevel%3D2');
  });

  it.each(['/', '/reset-password'])('stays on the public page %s when the session is over', async pathname => {
    vi.stubGlobal('window', { location: { pathname, search: '', assign } });
    signedIn(-5);
    refreshStatus = 401;

    await expect(apiFetch(`${API}/users/me`)).rejects.toThrow('session has ended');
    expect(assign).not.toHaveBeenCalled();
  });

  it('keeps the learner on the page when the server has a problem', async () => {
    signedIn(-5);
    refreshStatus = 503;

    await expect(apiFetch(`${API}/progress`)).rejects.toThrow('could not be renewed');
    expect(assign).not.toHaveBeenCalled();
  });
});

describe('signOut', () => {
  it('says when the server could not be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    expect(await signOut()).toBe(false);
  });
});

describe('pageAfterSignIn', () => {
  const origin = 'https://kuraflow.com';

  it('returns to the page the learner asked for', () => {
    expect(pageAfterSignIn('?redirect=%2Flessons%3Flevel%3D2', origin)).toBe('/lessons?level=2');
  });

  it.each(['', '?redirect=https://example.org', '?redirect=//example.org', '?redirect=/%5Cexample.org'])('stays on this site: %s', search => {
    expect(pageAfterSignIn(search, origin)).toBe('/dashboard');
  });
});
