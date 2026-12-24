import { getLanguages, getLevels, getModules, getLessons, getFlashcardDecks } from './api';

export interface SearchResultItem {
  id: string;
  type: 'lesson' | 'flashcard' | 'module';
  title: string;
  description: string;
  category: string;
  badgeText?: string;
  href: string;
  meta?: {
    estimatedMinutes?: number;
    xpReward?: number;
    cardCount?: number;
    levelCode?: string;
  };
}

let searchIndexRequest: Promise<SearchResultItem[]> | null = null;

export function fetchSearchIndex(): Promise<SearchResultItem[]> {
  if (!searchIndexRequest) {
    searchIndexRequest = buildSearchIndex().then((items) => {
      if (items.length === 0) searchIndexRequest = null;
      return items;
    });
  }
  return searchIndexRequest;
}

async function buildSearchIndex(): Promise<SearchResultItem[]> {
  const items: SearchResultItem[] = [];

  try {
    const languages = await getLanguages().catch(() => []);
    
    for (const lang of languages) {
      const levels = await getLevels(lang.id).catch(() => []);
      for (const lvl of levels) {
        const modules = await getModules(lvl.id).catch(() => []);
        for (const mod of modules) {
          items.push({
            id: `mod-${mod.id}`,
            type: 'module',
            title: mod.title,
            description: mod.description || `${mod.type.replace('_', ' ')} module in ${lvl.name || lvl.code}`,
            category: lvl.code,
            badgeText: mod.type.replace('_', ' '),
            href: `/lessons`,
            meta: {
              levelCode: lvl.code,
            },
          });

          const lessonsPromise = getLessons(mod.id).catch(() => []);
          const decksPromise = getFlashcardDecks(mod.id).catch(() => []);

          const [lessons, decks] = await Promise.all([lessonsPromise, decksPromise]);

          for (const lsn of lessons) {
            items.push({
              id: lsn.id,
              type: 'lesson',
              title: lsn.title,
              description: lsn.description || `Learn ${lsn.title}`,
              category: `${lvl.code} • ${mod.title}`,
              badgeText: `${lsn.estimatedMinutes} min`,
              href: `/lesson/${lsn.id}`,
              meta: {
                estimatedMinutes: lsn.estimatedMinutes,
                xpReward: lsn.xpReward,
                levelCode: lvl.code,
              },
            });
          }

          for (const dck of decks) {
            items.push({
              id: dck.id,
              type: 'flashcard',
              title: dck.title,
              description: dck.description || `Spaced repetition flashcard deck for ${mod.title}`,
              category: `${lvl.code} • ${mod.title}`,
              badgeText: `${dck.cardCount} cards`,
              href: `/flashcards`,
              meta: {
                cardCount: dck.cardCount,
                levelCode: lvl.code,
              },
            });
          }
        }
      }
    }
  } catch (error) {
    console.error('Error building search index:', error);
  }

  return items;
}

export function searchCatalog(
  items: SearchResultItem[],
  query: string,
  filterType: 'all' | 'lessons' | 'flashcards' = 'all'
): SearchResultItem[] {
  if (!query.trim()) return [];

  const cleanQuery = query.toLowerCase().trim();
  const queryWords = cleanQuery.split(/\s+/);

  return items.filter((item) => {
    if (filterType === 'lessons' && item.type !== 'lesson') return false;
    if (filterType === 'flashcards' && item.type !== 'flashcard') return false;

    const searchableText = `${item.title} ${item.description} ${item.category} ${item.badgeText || ''}`.toLowerCase();
    return queryWords.every((word) => searchableText.includes(word));
  });
}
