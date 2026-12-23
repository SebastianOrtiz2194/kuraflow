import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { contentSecurityPolicy } from '@/lib/contentSecurityPolicy';

const authPaths = ['/login', '/register', '/forgot-password'];
const publicPaths = ['/', '/reset-password', ...authPaths];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isAuthPath = authPaths.includes(pathname);
  const isPublicPath = publicPaths.includes(pathname);
  const isSignedIn = request.cookies.has('kf_session');

  if (!isPublicPath && !isSignedIn) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPath && isSignedIn) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);
  headers.set('x-nonce', nonce);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|scenery/|favicon.ico|sitemap.xml|robots.txt|sw.js|manifest.webmanifest|manifest.json|opengraph-image|icon|apple-icon).*)',
  ],
};

export default proxy;
