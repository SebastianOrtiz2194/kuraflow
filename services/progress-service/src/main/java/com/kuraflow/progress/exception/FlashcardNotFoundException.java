package com.kuraflow.progress.exception;

import java.util.UUID;

public class FlashcardNotFoundException extends RuntimeException {

    public FlashcardNotFoundException(UUID flashcardId) {
        super("Flashcard not found: " + flashcardId);
    }
}
