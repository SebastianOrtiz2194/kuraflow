package com.kuraflow.content.service;

import com.kuraflow.content.dto.FlashcardResponse;
import com.kuraflow.content.entity.Flashcard;
import com.kuraflow.content.entity.FlashcardDeck;
import com.kuraflow.content.repository.FlashcardDeckRepository;
import com.kuraflow.content.repository.FlashcardRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FlashcardServiceTest {

    @Mock
    private FlashcardRepository flashcardRepository;
    @Mock
    private FlashcardDeckRepository flashcardDeckRepository;
    @InjectMocks
    private FlashcardService flashcardService;

    @Test
    @DisplayName("Cards come in the order asked, and a card that is gone is left out")
    void keepsTheOrder() {
        Flashcard first = card();
        Flashcard second = card();
        List<UUID> asked = List.of(second.getId(), UUID.randomUUID(), first.getId());
        when(flashcardRepository.findAllById(asked)).thenReturn(List.of(first, second));

        assertThat(flashcardService.getFlashcardsByIds(asked))
                .extracting(FlashcardResponse::id)
                .containsExactly(second.getId(), first.getId());
    }

    @Test
    @DisplayName("Refuses to load too many cards at once")
    void tooManyCards() {
        List<UUID> ids = Stream.generate(UUID::randomUUID).limit(FlashcardService.MAX_CARDS_PER_REQUEST + 1).toList();

        assertThatThrownBy(() -> flashcardService.getFlashcardsByIds(ids)).isInstanceOf(IllegalArgumentException.class);
    }

    private static Flashcard card() {
        return Flashcard.builder().id(UUID.randomUUID()).deck(FlashcardDeck.builder().id(UUID.randomUUID()).build()).build();
    }
}
