package com.kuraflow.content.service;

import com.kuraflow.content.BaseIntegrationTest;
import com.kuraflow.content.dto.LessonContentResponse;
import com.kuraflow.content.entity.Flashcard;
import com.kuraflow.content.entity.FlashcardDeck;
import com.kuraflow.content.entity.Language;
import com.kuraflow.content.entity.Lesson;
import com.kuraflow.content.entity.LessonContent;
import com.kuraflow.content.entity.Level;
import com.kuraflow.content.entity.Module;
import com.kuraflow.content.repository.FlashcardDeckRepository;
import com.kuraflow.content.repository.FlashcardRepository;
import com.kuraflow.content.repository.LanguageRepository;
import com.kuraflow.content.repository.LessonContentRepository;
import com.kuraflow.content.repository.LessonRepository;
import com.kuraflow.content.repository.LevelRepository;
import com.kuraflow.content.repository.ModuleRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class PracticeIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private PracticeService practiceService;
    @Autowired
    private LanguageRepository languageRepository;
    @Autowired
    private LevelRepository levelRepository;
    @Autowired
    private ModuleRepository moduleRepository;
    @Autowired
    private LessonRepository lessonRepository;
    @Autowired
    private LessonContentRepository lessonContentRepository;
    @Autowired
    private FlashcardDeckRepository deckRepository;
    @Autowired
    private FlashcardRepository flashcardRepository;

    @Test
    @DisplayName("Sends every kind of exercise as it is in the lesson, and nothing to read")
    void sendsExercisesAsTheyAre() {
        Lesson lesson = lesson(module());
        Map<String, Object> gap = Map.of("sentence", "She ___ to work.", "answer", "goes");
        Map<String, Object> order = Map.of("words", List.of("を", "水"), "correct", List.of("水", "を"));
        add(lesson, "EXPLANATION", Map.of("html", "<p>Read me</p>"));
        add(lesson, "QUIZ_FILLBLANK", gap);
        add(lesson, "QUIZ_REORDER", order);
        add(lesson(module()), "QUIZ_FILLBLANK", Map.of("sentence", "Another lesson ___", "answer", "no"));

        List<LessonContentResponse> exercises = practiceService.pickExercises(Set.of(lesson.getId()), 10);

        assertThat(exercises).extracting(LessonContentResponse::contentType, LessonContentResponse::body)
                .containsExactlyInAnyOrder(tuple("QUIZ_FILLBLANK", gap), tuple("QUIZ_REORDER", order));
    }

    @Test
    @DisplayName("Asks for the meaning of a word, with other meanings of the same deck")
    void asksForMeanings() {
        Lesson lesson = lesson(module());
        FlashcardDeck deck = deckRepository.save(FlashcardDeck.builder().module(lesson.getModule()).title("Deck").build());
        IntStream.range(0, 8).forEach(i -> flashcardRepository.save(Flashcard.builder().deck(deck).sortOrder(i)
                .front(Map.of("text", "word" + i, "reading", "reading" + i))
                .back(Map.of("text", "meaning" + i, "example", "")).build()));

        List<LessonContentResponse> exercises = practiceService.pickExercises(Set.of(lesson.getId()), 5);

        assertThat(exercises).hasSize(5).allSatisfy(exercise -> {
            assertThat(exercise.contentType()).isEqualTo("QUIZ_MCQ");
            String number = exercise.body().get("question").toString().replace("word", "");
            List<?> options = (List<?>) exercise.body().get("options");
            assertThat(options).hasSize(4).doesNotHaveDuplicates();
            assertThat(options.get((int) exercise.body().get("correct"))).isEqualTo("meaning" + number);
            assertThat(exercise.body()).containsEntry("explanation", "reading" + number);
        });
    }

    @Test
    @DisplayName("Mixes both, and never sends more than asked")
    void mixesBoth() {
        Lesson lesson = lesson(module());
        IntStream.range(0, 12).forEach(i -> add(lesson, "QUIZ_FILLBLANK", Map.of("sentence", i + " ___", "answer", "x")));
        FlashcardDeck deck = deckRepository.save(FlashcardDeck.builder().module(lesson.getModule()).title("Deck").build());
        IntStream.range(0, 8).forEach(i -> flashcardRepository.save(Flashcard.builder().deck(deck).sortOrder(i)
                .front(Map.of("text", "word" + i)).back(Map.of("text", "meaning" + i)).build()));

        List<LessonContentResponse> exercises = practiceService.pickExercises(Set.of(lesson.getId()), 10);

        assertThat(exercises).hasSize(10);
        assertThat(exercises).filteredOn(exercise -> exercise.contentType().equals("QUIZ_MCQ")).hasSize(4);
    }

    @Test
    @DisplayName("Refuses no lessons, and too many")
    void refusesOddRequests() {
        assertThatThrownBy(() -> practiceService.pickExercises(Set.of(), 10)).isInstanceOf(IllegalArgumentException.class);
        List<UUID> tooMany = IntStream.rangeClosed(0, PracticeService.MAX_LESSONS).mapToObj(i -> UUID.randomUUID()).toList();
        assertThatThrownBy(() -> practiceService.pickExercises(tooMany, 10)).isInstanceOf(IllegalArgumentException.class);
    }

    private Module module() {
        String code = UUID.randomUUID().toString().substring(0, 5);
        Language language = languageRepository.save(Language.builder().code(code).name("Test").framework("TEST").build());
        Level level = levelRepository.save(Level.builder().language(language).code("T1").name("T1").sortOrder(1).build());
        return moduleRepository.save(Module.builder().level(level).type("GRAMMAR").title("Module").sortOrder(1).build());
    }

    private Lesson lesson(Module module) {
        return lessonRepository.save(Lesson.builder().module(module).title("Lesson").sortOrder(1).build());
    }

    private void add(Lesson lesson, String type, Map<String, Object> body) {
        lessonContentRepository.save(LessonContent.builder().lesson(lesson).contentType(type).sortOrder(1).body(body).build());
    }

    private static org.assertj.core.groups.Tuple tuple(Object... values) {
        return org.assertj.core.groups.Tuple.tuple(values);
    }
}
