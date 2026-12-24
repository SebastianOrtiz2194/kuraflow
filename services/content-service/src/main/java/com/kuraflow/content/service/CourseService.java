package com.kuraflow.content.service;

import com.kuraflow.content.dto.CourseResponse;
import com.kuraflow.content.dto.CourseResponse.LevelOutline;
import com.kuraflow.content.dto.CourseResponse.ModuleOutline;
import com.kuraflow.content.dto.FlashcardDeckResponse;
import com.kuraflow.content.dto.LanguageResponse;
import com.kuraflow.content.dto.LessonResponse;
import com.kuraflow.content.dto.LevelResponse;
import com.kuraflow.content.dto.ModuleResponse;
import com.kuraflow.content.entity.FlashcardDeck;
import com.kuraflow.content.entity.Language;
import com.kuraflow.content.entity.Lesson;
import com.kuraflow.content.entity.Level;
import com.kuraflow.content.entity.Module;
import com.kuraflow.content.exception.ResourceNotFoundException;
import com.kuraflow.content.repository.FlashcardDeckRepository;
import com.kuraflow.content.repository.LanguageRepository;
import com.kuraflow.content.repository.LessonRepository;
import com.kuraflow.content.repository.LevelRepository;
import com.kuraflow.content.repository.ModuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final LanguageRepository languageRepository;
    private final LevelRepository levelRepository;
    private final ModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final FlashcardDeckRepository deckRepository;

    /** Five questions to the database, however many levels the course has. */
    @Cacheable(value = "course", key = "#code")
    @Transactional(readOnly = true)
    public CourseResponse getCourse(String code) {
        Language language = languageRepository.findByCode(code).orElseThrow(() -> new ResourceNotFoundException("Course", "code", code));
        Map<UUID, List<Module>> modules = moduleRepository.findByLevel_Language_IdOrderBySortOrder(language.getId()).stream()
                .collect(Collectors.groupingBy(module -> module.getLevel().getId()));
        Map<UUID, List<Lesson>> lessons = lessonRepository.findByModule_Level_Language_IdOrderBySortOrder(language.getId()).stream()
                .collect(Collectors.groupingBy(lesson -> lesson.getModule().getId()));
        Map<UUID, List<FlashcardDeck>> decks = deckRepository.findByModule_Level_Language_IdOrderByCreatedAt(language.getId()).stream()
                .collect(Collectors.groupingBy(deck -> deck.getModule().getId()));

        List<LevelOutline> levels = levelRepository.findByLanguageIdOrderBySortOrder(language.getId()).stream()
                .map(level -> new LevelOutline(toResponse(level), modules.getOrDefault(level.getId(), List.of()).stream()
                        .map(module -> new ModuleOutline(toResponse(module),
                                lessons.getOrDefault(module.getId(), List.of()).stream().map(CourseService::toResponse).toList(),
                                decks.getOrDefault(module.getId(), List.of()).stream().map(CourseService::toResponse).toList()))
                        .toList()))
                .toList();
        return new CourseResponse(new LanguageResponse(language.getId(), language.getCode(), language.getName(),
                language.getFramework(), language.getIsActive()), levels);
    }

    private static LevelResponse toResponse(Level level) {
        return new LevelResponse(level.getId(), level.getLanguage().getId(), level.getCode(), level.getName(),
                level.getDescription(), level.getSortOrder(), level.getTotalXpRequired());
    }

    private static ModuleResponse toResponse(Module module) {
        return new ModuleResponse(module.getId(), module.getLevel().getId(), module.getType(), module.getTitle(),
                module.getDescription(), module.getSortOrder(), module.getIconUrl());
    }

    private static LessonResponse toResponse(Lesson lesson) {
        return new LessonResponse(lesson.getId(), lesson.getModule().getId(), lesson.getTitle(), lesson.getShortTitle(), lesson.getSign(),
                lesson.getDescription(), lesson.getSortOrder(), lesson.getEstimatedMinutes(), lesson.getXpReward());
    }

    private static FlashcardDeckResponse toResponse(FlashcardDeck deck) {
        return new FlashcardDeckResponse(deck.getId(), deck.getModule().getId(), deck.getTitle(), deck.getDescription(), deck.getCardCount());
    }
}
