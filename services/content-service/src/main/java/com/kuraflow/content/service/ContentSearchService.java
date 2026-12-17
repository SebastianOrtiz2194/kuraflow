package com.kuraflow.content.service;

import com.kuraflow.content.dto.search.ContentSearchResultDto;
import com.kuraflow.content.dto.search.ContentSearchResultType;
import com.kuraflow.content.repository.FlashcardRepository;
import com.kuraflow.content.repository.LessonRepository;
import com.kuraflow.content.repository.ModuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ContentSearchService {

    private final LessonRepository lessonRepository;
    private final ModuleRepository moduleRepository;
    private final FlashcardRepository flashcardRepository;

    private static final int MAX_FLASHCARD_RESULTS = 10;

    @Transactional(readOnly = true)
    public List<ContentSearchResultDto> search(String query) {
        if (query == null || query.trim().isEmpty()) {
            return List.of();
        }

        String q = query.trim();
        List<ContentSearchResultDto> results = new ArrayList<>();
        results.addAll(searchLessons(q));
        results.addAll(searchModules(q));
        results.addAll(searchFlashcardsByTag(q));
        return results;
    }

    private List<ContentSearchResultDto> searchLessons(String q) {
        return lessonRepository.findByTitleContainingIgnoreCase(q).stream()
                .map(lesson -> ContentSearchResultDto.builder()
                        .id(lesson.getId())
                        .type(ContentSearchResultType.LESSON)
                        .title(lesson.getTitle())
                        .description(lesson.getDescription())
                        .parentId(lesson.getModule() != null ? lesson.getModule().getId() : null)
                        .extraInfo(lesson.getXpReward() + " XP • " + lesson.getEstimatedMinutes() + " min")
                        .build())
                .toList();
    }

    private List<ContentSearchResultDto> searchModules(String q) {
        return moduleRepository.findByTitleContainingIgnoreCase(q).stream()
                .map(module -> ContentSearchResultDto.builder()
                        .id(module.getId())
                        .type(ContentSearchResultType.MODULE)
                        .title(module.getTitle())
                        .description(module.getDescription())
                        .parentId(module.getLevel() != null ? module.getLevel().getId() : null)
                        .extraInfo(module.getType())
                        .build())
                .toList();
    }

    private List<ContentSearchResultDto> searchFlashcardsByTag(String q) {
        return flashcardRepository.findByTag(q.toLowerCase(), PageRequest.of(0, MAX_FLASHCARD_RESULTS)).stream()
                .map(card -> ContentSearchResultDto.builder()
                        .id(card.getId())
                        .type(ContentSearchResultType.FLASHCARD)
                        .title("Flashcard: " + (card.getTags() != null && card.getTags().length > 0 ? card.getTags()[0] : "Vocab"))
                        .description(card.getBack() != null ? card.getBack().toString() : "")
                        .parentId(card.getDeck() != null ? card.getDeck().getId() : null)
                        .extraInfo("Tag: " + q)
                        .build())
                .toList();
    }
}
