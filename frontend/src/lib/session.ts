import { isPublicPage } from './publicPages';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

/**
 * The tokens are in cookies that scripts can't read. This one is readable: it holds the second when the
 * access token expires, and it lasts as long as the session.
 */
const SESSION_COOKIE = 'kf_session';
const REFRESH_LOCK = 'kf-refresh';
const CHANNEL = 'kf-session';

function sessionCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const entry = document.cookie.split('; ').find(cookie => cookie.startsWith(`${SESSION_COOKIE}=`));
  return entry ? entry.slice(SESSION_COOKIE.length + 1) : null;
}

export function isSignedIn(): boolean {
  return sessionCookie() !== null;
}

function accessTokenExpired(cookie: string): boolean {
  return Number(cookie) * 1000 <= Date.now();
}

/** One tab renews the session, and the others wait for it: a refresh token works only once. */
async function withRefreshLock(work: () => Promise<boolean>): Promise<boolean> {
  return navigator.locks ? await navigator.locks.request(REFRESH_LOCK, work) : work();
}

let renewal: Promise<boolean> | null = null;

/** Returns false when the session is over. `seen` is the cookie that the caller found too old. */
function renewSession(seen: string): Promise<boolean> {
  renewal ??= withRefreshLock(async () => {
    const current = sessionCookie();
    if (current === null) return false;
    if (current !== seen) return true;

    const response = await fetch(`${API_BASE_URL}/auth/refresh`, { method: 'POST', credentials: 'include', keepalive: true });
    if (response.status === 401) return false;
    if (!response.ok) throw new Error('The session could not be renewed');
    return true;
  }).finally(() => {
    renewal = null;
  });
  return renewal;
}

/** Public pages stay open: a link to a new password must work in a browser with an old session. */
function goToLogin() {
  const { pathname, search } = window.location;
  if (isPublicPage(pathname)) return;
  // A full load, so that nothing of the old session stays in memory.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?redirect=${encodeURIComponent(pathname + search)}`);
}

/** `fetch` for our API: it sends the session, and renews it when the access token has expired. */
export async function apiFetch(request: string | Request, init: RequestInit = {}): Promise<Response> {
  // A request can be read only once, and it may have to go out twice.
  const send = () => fetch(request instanceof Request ? request.clone() : request, { ...init, credentials: 'include' });

  const cookie = sessionCookie();
  if (cookie === null) return send();

  if (!accessTokenExpired(cookie)) {
    const response = await send();
    if (response.status !== 401) return response;
  }

  if (await renewSession(cookie)) return send();
  goToLogin();
  throw new Error('Your session has ended. Sign in again.');
}

export type SignInResult = 'ok' | 'rejected' | 'too-many' | 'error';

async function startSession(path: 'login' | 'register', body: object): Promise<SignInResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.ok) return 'ok';
    if (response.status === 429) return 'too-many';
    return response.status === 400 || response.status === 401 ? 'rejected' : 'error';
  } catch {
    return 'error';
  }
}

export const signIn = (email: string, password: string) => startSession('login', { email, password });

export const signUp = (displayName: string, email: string, password: string) =>
  startSession('register', { displayName, email, password });

/** Returns false when the server could not be told, so the session is still open. */
export async function signOut(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST', credentials: 'include' });
    if (!response.ok) return false;
  } catch {
    return false;
  }
  new BroadcastChannel(CHANNEL).postMessage('signed-out');
  return true;
}

/** Calls back when another tab signs out. */
export function onSignedOutElsewhere(callback: () => void): () => void {
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = callback;
  return () => channel.close();
}

/** Tokens were kept here before they moved to cookies. */
export function forgetStoredTokens() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  document.cookie = 'accessToken=; path=/; max-age=0';
}

/** Where to go after signing in. Only pages of this site are accepted. */
export function pageAfterSignIn(search: string, origin: string): string {
  const target = new URLSearchParams(search).get('redirect');
  if (!target?.startsWith('/')) return '/dashboard';
  const url = new URL(target, origin);
  return url.origin === origin ? url.pathname + url.search : '/dashboard';
}
