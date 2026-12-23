package com.kuraflow.content.service;

import com.kuraflow.content.dto.FlashcardDeckResponse;
import com.kuraflow.content.dto.FlashcardResponse;
import com.kuraflow.content.dto.PagedResponse;
import com.kuraflow.content.entity.Flashcard;
import com.kuraflow.content.entity.FlashcardDeck;
import com.kuraflow.content.exception.ResourceNotFoundException;
import com.kuraflow.content.repository.FlashcardDeckRepository;
import com.kuraflow.content.repository.FlashcardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FlashcardService {

    static final int MAX_CARDS_PER_REQUEST = 100;

    private final FlashcardRepository flashcardRepository;
    private final FlashcardDeckRepository flashcardDeckRepository;

    @Cacheable(value = "flashcards", key = "{#deckId, #pageNo, #pageSize}")
    public PagedResponse<FlashcardResponse> getFlashcardsByDeck(UUID deckId, int pageNo, int pageSize) {
        Pageable pageable = PageRequest.of(pageNo, pageSize, Sort.by("sortOrder").ascending());
        Page<Flashcard> flashcardPage = flashcardRepository.findByDeckId(deckId, pageable);

        return new PagedResponse<>(
                flashcardPage.getContent().stream().map(this::mapToResponse).toList(),
                flashcardPage.getNumber(),
                flashcardPage.getSize(),
                flashcardPage.getTotalElements(),
                flashcardPage.getTotalPages(),
                flashcardPage.isLast()
        );
    }

    @Cacheable(value = "flashcards-by-tag", key = "{#tag, #pageNo, #pageSize}")
    public PagedResponse<FlashcardResponse> getFlashcardsByTag(String tag, int pageNo, int pageSize) {
        Pageable pageable = PageRequest.of(pageNo, pageSize, Sort.by("id").ascending());
        Page<Flashcard> flashcardPage = flashcardRepository.findByTag(tag, pageable);

        return new PagedResponse<>(
                flashcardPage.getContent().stream().map(this::mapToResponse).toList(),
                flashcardPage.getNumber(),
                flashcardPage.getSize(),
                flashcardPage.getTotalElements(),
                flashcardPage.getTotalPages(),
                flashcardPage.isLast()
        );
    }

    @Cacheable(value = "flashcard", key = "#id")
    public FlashcardResponse getFlashcardById(UUID id) {
        Flashcard flashcard = flashcardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Flashcard", "id", id));
        return mapToResponse(flashcard);
    }

    public List<FlashcardResponse> getFlashcardsByIds(List<UUID> ids) {
        if (ids.size() > MAX_CARDS_PER_REQUEST) {
            throw new IllegalArgumentException("Ask for at most " + MAX_CARDS_PER_REQUEST + " cards at a time");
        }

        Map<UUID, Flashcard> found = flashcardRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Flashcard::getId, Function.identity()));
        return ids.stream().map(found::get).filter(Objects::nonNull).map(this::mapToResponse).toList();
    }

    public List<FlashcardDeckResponse> getDecksByModule(UUID moduleId) {
        List<FlashcardDeck> decks = flashcardDeckRepository.findByModuleId(moduleId);
        return decks.stream()
                .map(this::mapDeckToResponse)
                .toList();
    }

    private FlashcardDeckResponse mapDeckToResponse(FlashcardDeck deck) {
        return new FlashcardDeckResponse(
                deck.getId(),
                deck.getModule().getId(),
                deck.getTitle(),
                deck.getDescription(),
                deck.getCardCount()
        );
    }

    private FlashcardResponse mapToResponse(Flashcard flashcard) {
        return new FlashcardResponse(
                flashcard.getId(),
                flashcard.getDeck().getId(),
                flashcard.getFront(),
                flashcard.getBack(),
                flashcard.getTags(),
                flashcard.getSortOrder()
        );
    }
}
