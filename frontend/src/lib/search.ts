import { loadLevels, type LevelWithModules } from './courseProgress';
import { COURSES } from './courses';

export interface SearchResultItem {
  id: string;
  type: 'lesson' | 'flashcard' | 'module';
  title: string;
  description: string;
  /** The level, and the module if it is inside one. */
  category: string;
  badgeText: string;
  href: string;
}

/** Everything that the search can find in both courses. The courses are shared with the other pages. */
export async function fetchSearchIndex(): Promise<SearchResultItem[]> {
  const courses = await Promise.all(Object.keys(COURSES).map(code =>
    loadLevels(code).then(levels => itemsOf(code, levels), error => {
      console.error('The search has no lessons of a course:', error);
      return [];
    })));
  return courses.flat();
}

export function itemsOf(courseCode: string, levels: LevelWithModules[]): SearchResultItem[] {
  return levels.flatMap(level => level.modules.flatMap(module => {
    const category = `${level.code} • ${module.title}`;
    return [
      {
        id: `mod-${module.id}`,
        type: 'module' as const,
        title: module.title,
        description: module.description ?? '',
        category: level.code,
        badgeText: 'Module',
        href: `/lessons?course=${courseCode}&level=${level.id}`,
      },
      ...module.lessons.map(lesson => ({
        id: lesson.id,
        type: 'lesson' as const,
        title: lesson.title,
        description: lesson.description ?? '',
        category,
        badgeText: `${lesson.estimatedMinutes} min`,
        href: `/lesson/${lesson.id}`,
      })),
      ...module.decks.map(deck => ({
        id: deck.id,
        type: 'flashcard' as const,
        title: deck.title,
        description: deck.description ?? '',
        category,
        badgeText: `${deck.cardCount} cards`,
        href: `/flashcards/deck/${deck.id}`,
      })),
    ];
  }));
}

export function searchCatalog(items: SearchResultItem[], query: string): SearchResultItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return items.filter(item => {
    const text = `${item.title} ${item.description} ${item.category} ${item.badgeText}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
