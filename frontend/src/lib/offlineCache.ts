export const CONTENT_CACHE = 'content-cache';

/** Filled by earlier versions. They can hold one learner's data on a shared device. */
export const OLD_CACHES = ['api-cache', 'lesson-cache', 'apis', 'cross-origin'];

export const isApi = (url: URL) => url.pathname.startsWith('/api/');

/** Lessons, cards and levels are the same for everybody, so they can stay on the device. */
export const isSharedContent = (url: URL) => url.pathname.startsWith('/api/content/');
