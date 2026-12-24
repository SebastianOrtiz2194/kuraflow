package com.kuraflow.content;

import com.kuraflow.content.dto.CourseResponse;
import com.kuraflow.content.dto.FlashcardDeckResponse;
import com.kuraflow.content.dto.LessonResponse;
import com.kuraflow.content.entity.FlashcardDeck;
import com.kuraflow.content.entity.Language;
import com.kuraflow.content.entity.Lesson;
import com.kuraflow.content.entity.Level;
import com.kuraflow.content.entity.Module;
import com.kuraflow.content.repository.FlashcardDeckRepository;
import com.kuraflow.content.repository.LanguageRepository;
import com.kuraflow.content.repository.LessonRepository;
import com.kuraflow.content.repository.LevelRepository;
import com.kuraflow.content.repository.ModuleRepository;
import com.kuraflow.content.service.CourseService;
import com.kuraflow.testsupport.ApiDescription;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Transactional
@AutoConfigureMockMvc
class CourseIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private CourseService courseService;
    @Autowired
    private LanguageRepository languages;
    @Autowired
    private LevelRepository levels;
    @Autowired
    private ModuleRepository modules;
    @Autowired
    private LessonRepository lessons;
    @Autowired
    private FlashcardDeckRepository decks;

    @Test
    @DisplayName("One answer has the whole course in order, and nothing of other courses, also from the cache")
    void aWholeCourse() {
        Language course = languages.save(Language.builder().code("c1").name("Course").framework("TEST").build());
        Level second = level(course, "B", 2);
        Level first = level(course, "A", 1);
        Module words = module(first, "Words", 2);
        Module grammar = module(first, "Grammar", 1);
        lesson(grammar, "Later", 2);
        lesson(grammar, "Sooner", 1);
        decks.save(FlashcardDeck.builder().module(words).title("Deck").cardCount(3).build());
        lesson(module(level(languages.save(Language.builder().code("c2").name("Other").framework("TEST").build()), "X", 1), "Other", 1), "Other", 1);

        CourseResponse answer = courseService.getCourse("c1");

        assertThat(answer.levels()).extracting(level -> level.level().code()).containsExactly("A", "B");
        assertThat(answer.levels().get(1).level().id()).isEqualTo(second.getId());
        assertThat(answer.levels().get(1).modules()).isEmpty();
        assertThat(answer.levels().get(0).modules()).extracting(module -> module.module().title()).containsExactly("Grammar", "Words");
        assertThat(answer.levels().get(0).modules().get(0).lessons()).extracting(LessonResponse::title).containsExactly("Sooner", "Later");
        assertThat(answer.levels().get(0).modules().get(1).decks()).extracting(FlashcardDeckResponse::title).containsExactly("Deck");
        assertThat(courseService.getCourse("c1")).isEqualTo(answer);
    }

    @Test
    @DisplayName("An unknown course is 404")
    void unknownCourse() throws Exception {
        mvc.perform(get("/api/content/courses/nothing")).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("The web app knows this version of the API")
    void apiDescriptionIsUpToDate() throws Exception {
        ApiDescription.isUpToDate(mvc, "content");
    }

    private Level level(Language language, String code, int order) {
        return levels.save(Level.builder().language(language).code(code).name(code).sortOrder(order).build());
    }

    private Module module(Level level, String title, int order) {
        return modules.save(Module.builder().level(level).type("GRAMMAR").title(title).sortOrder(order).build());
    }

    private void lesson(Module module, String title, int order) {
        lessons.save(Lesson.builder().module(module).title(title).sortOrder(order).build());
    }
}
