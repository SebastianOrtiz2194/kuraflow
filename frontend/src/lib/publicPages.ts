/** Pages for people without a session. Somebody who is signed in goes to the dashboard instead. */
export const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

const PUBLIC_PAGES = ['/', '/reset-password', ...AUTH_PAGES];

export const isPublicPage = (pathname: string) => PUBLIC_PAGES.includes(pathname);
