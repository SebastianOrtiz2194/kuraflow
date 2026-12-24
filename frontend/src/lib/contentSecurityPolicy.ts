const API_URLS = [
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api',
  process.env.NEXT_PUBLIC_GAMIFICATION_URL,
  process.env.NEXT_PUBLIC_USERS_URL,
];

/** Only scripts that carry the nonce run, and the page only talks to our API. */
export function contentSecurityPolicy(nonce: string, isDev = process.env.NODE_ENV === 'development'): string {
  const apiOrigins = [...new Set(API_URLS.flatMap(url => (url ? [new URL(url).origin] : [])))];

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigins.join(' ')}${isDev ? ' ws:' : ''}`,
    "media-src 'self' https:",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
