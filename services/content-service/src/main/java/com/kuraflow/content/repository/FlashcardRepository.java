package com.kuraflow.content.repository;

import com.kuraflow.content.entity.Flashcard;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface FlashcardRepository extends JpaRepository<Flashcard, UUID> {
    Page<Flashcard> findByDeckId(UUID deckId, Pageable pageable);

    @Query(value = "SELECT * FROM flashcards f WHERE :tag = ANY(f.tags)", 
           countQuery = "SELECT count(*) FROM flashcards f WHERE :tag = ANY(f.tags)",
           nativeQuery = true)
    Page<Flashcard> findByTag(String tag, Pageable pageable);

    /** Cards from the decks of the modules that these lessons are in. */
    @Query(nativeQuery = true, value = """
            SELECT f.* FROM flashcards f JOIN flashcard_decks d ON d.id = f.deck_id
            WHERE d.module_id IN (SELECT module_id FROM lessons WHERE id IN (:lessonIds)) ORDER BY random() LIMIT :limit
            """)
    List<Flashcard> findRandomOfLessons(Collection<UUID> lessonIds, int limit);

    @Query(nativeQuery = true, value = "SELECT * FROM flashcards WHERE deck_id = :deckId AND id <> :cardId ORDER BY random() LIMIT :limit")
    List<Flashcard> findRandomOthers(UUID deckId, UUID cardId, int limit);
}
