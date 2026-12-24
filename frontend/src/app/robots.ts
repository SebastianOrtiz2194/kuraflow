import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

/** These pages need an account, so a search engine only finds the sign-in form there. */
const SIGNED_IN = ['/dashboard', '/streak', '/lesson', '/flashcards', '/leaderboard', '/profile', '/settings'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: SIGNED_IN },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
