package com.kuraflow.content.repository;

import com.kuraflow.content.entity.FlashcardDeck;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface FlashcardDeckRepository extends JpaRepository<FlashcardDeck, UUID> {
    List<FlashcardDeck> findByModuleId(UUID moduleId);

    List<FlashcardDeck> findByModule_Level_Language_IdOrderByCreatedAt(UUID languageId);
}
