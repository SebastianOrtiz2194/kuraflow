import { StudySession } from '@/components/flashcards/StudySession';

export default async function DeckPage({ params }: { params: Promise<{ deckId: string }> }) {
  const { deckId } = await params;
  return <main id="content"><StudySession deckId={deckId} /></main>;
}
