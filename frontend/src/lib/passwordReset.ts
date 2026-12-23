const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

export type RequestResult = 'ok' | 'too-many' | 'error';
export type ResetResult = RequestResult | 'invalid-link';

/** The email puts the token after the #, a part of the address that browsers don't send to servers. */
export function resetTokenFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get('token') || null;
}

async function post(path: string, body: object): Promise<number> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return response.status;
  } catch {
    return 0;
  }
}

function resultFor(status: number): RequestResult {
  if (status >= 200 && status < 300) return 'ok';
  return status === 429 ? 'too-many' : 'error';
}

export async function requestPasswordReset(email: string): Promise<RequestResult> {
  return resultFor(await post('forgot-password', { email }));
}

export async function resetPassword(token: string, password: string): Promise<ResetResult> {
  const status = await post('reset-password', { token, password });
  return status === 400 ? 'invalid-link' : resultFor(status);
}
