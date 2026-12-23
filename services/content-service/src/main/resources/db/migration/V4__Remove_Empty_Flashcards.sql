-- Two decks ended with a card that had no text on either side.
DELETE FROM flashcards WHERE COALESCE(front ->> 'text', '') = '' AND COALESCE(back ->> 'text', '') = '';

UPDATE flashcard_decks SET description = REPLACE(description, '45 ', '44 ')
WHERE title IN ('B1 Professional Vocabulary', 'N5 Vocabulary Expansion');

UPDATE flashcard_decks deck SET card_count = cards.total
FROM (SELECT deck_id, COUNT(*) AS total FROM flashcards GROUP BY deck_id) cards
WHERE cards.deck_id = deck.id AND deck.card_count <> cards.total;
