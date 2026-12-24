package com.kuraflow.content.service;

import com.kuraflow.content.BaseIntegrationTest;
import com.kuraflow.content.dto.LessonPlaceResponse;
import com.kuraflow.content.entity.Language;
import com.kuraflow.content.entity.Lesson;
import com.kuraflow.content.entity.Level;
import com.kuraflow.content.entity.Module;
import com.kuraflow.content.exception.ResourceNotFoundException;
import com.kuraflow.content.repository.LanguageRepository;
import com.kuraflow.content.repository.LessonRepository;
import com.kuraflow.content.repository.LevelRepository;
import com.kuraflow.content.repository.ModuleRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class LessonPlaceIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private LessonService lessonService;
    @Autowired
    private LanguageRepository languageRepository;
    @Autowired
    private LevelRepository levelRepository;
    @Autowired
    private ModuleRepository moduleRepository;
    @Autowired
    private LessonRepository lessonRepository;

    @Test
    @DisplayName("Knows the lessons of the module and of the level, also from the cache")
    void knowsTheLessonsAround() {
        Language language = languageRepository.save(Language.builder().code("xx").name("Test").framework("TEST").build());
        Level level = level(language, "T1");
        Module grammar = module(level);
        Lesson first = lesson(grammar);
        Lesson second = lesson(grammar);
        Lesson word = lesson(module(level));
        lesson(module(level(language, "T2")));

        LessonPlaceResponse place = lessonService.getLessonPlace(first.getId());

        assertThat(place.xpReward()).isEqualTo(15);
        assertThat(place.moduleLessonIds()).containsExactlyInAnyOrder(first.getId(), second.getId());
        assertThat(place.levelLessonIds()).containsExactlyInAnyOrder(first.getId(), second.getId(), word.getId());
        assertThat(lessonService.getLessonPlace(first.getId())).isEqualTo(place);
    }

    @Test
    @DisplayName("Says when a lesson does not exist")
    void unknownLesson() {
        assertThatThrownBy(() -> lessonService.getLessonPlace(UUID.randomUUID())).isInstanceOf(ResourceNotFoundException.class);
    }

    private Level level(Language language, String code) {
        return levelRepository.save(Level.builder().language(language).code(code).name(code).sortOrder(1).build());
    }

    private Module module(Level level) {
        return moduleRepository.save(Module.builder().level(level).type("GRAMMAR").title("Module").sortOrder(1).build());
    }

    private Lesson lesson(Module module) {
        return lessonRepository.save(Lesson.builder().module(module).title("Lesson").sortOrder(1).xpReward(15).build());
    }
}
