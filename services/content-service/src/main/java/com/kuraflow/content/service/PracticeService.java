package com.kuraflow.content.service;

import com.kuraflow.content.dto.LessonContentResponse;
import com.kuraflow.content.entity.Flashcard;
import com.kuraflow.content.repository.FlashcardRepository;
import com.kuraflow.content.repository.LessonContentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Stream;

/** Mixes exercises of the given lessons with words of their decks. All of them look like the exercises of a lesson. */
@Service
@RequiredArgsConstructor
public class PracticeService {

    static final int MAX_LESSONS = 100;
    static final int MAX_EXERCISES = 25;

    private static final int OTHER_MEANINGS = 3;

    private final LessonContentRepository lessonContentRepository;
    private final FlashcardRepository flashcardRepository;

    @Transactional(readOnly = true)
    public List<LessonContentResponse> pickExercises(Collection<UUID> lessonIds, int limit) {
        if (lessonIds.isEmpty() || lessonIds.size() > MAX_LESSONS) {
            throw new IllegalArgumentException("Ask for 1 to " + MAX_LESSONS + " lessons");
        }
        int total = Math.clamp(limit, 1, MAX_EXERCISES);

        List<LessonContentResponse> exercises = lessonContentRepository.findRandomExercises(lessonIds, total).stream()
                .map(content -> new LessonContentResponse(
                        content.getId(), content.getContentType(), content.getSortOrder(), content.getTitle(), content.getBody()))
                .toList();
        int words = Math.max(total * 2 / 5, total - exercises.size());
        List<LessonContentResponse> meanings = flashcardRepository.findRandomOfLessons(lessonIds, words).stream()
                .map(this::askForTheMeaning)
                .filter(Objects::nonNull)
                .toList();

        List<LessonContentResponse> mixed = new ArrayList<>(meanings);
        exercises.stream().limit(total - meanings.size()).forEach(mixed::add);
        Collections.shuffle(mixed);
        return mixed;
    }

    /** The wrong meanings come from the same deck, so they are about the same thing. */
    private LessonContentResponse askForTheMeaning(Flashcard card) {
        String word = text(card.getFront(), "text");
        String meaning = text(card.getBack(), "text");
        List<String> others = flashcardRepository.findRandomOthers(card.getDeck().getId(), card.getId(), OTHER_MEANINGS * 2).stream()
                .map(other -> text(other.getBack(), "text"))
                .filter(other -> !other.isEmpty() && !other.equalsIgnoreCase(meaning))
                .distinct()
                .limit(OTHER_MEANINGS)
                .toList();
        if (word.isEmpty() || meaning.isEmpty() || others.isEmpty()) {
            return null;
        }

        List<String> options = new ArrayList<>(Stream.concat(Stream.of(meaning), others.stream()).toList());
        Collections.shuffle(options);
        return new LessonContentResponse(card.getId(), "QUIZ_MCQ", 0, "Pick the meaning", Map.of(
                "question", word,
                "options", options,
                "correct", options.indexOf(meaning),
                "explanation", noteOf(card, word)));
    }

    private static String noteOf(Flashcard card, String word) {
        String reading = text(card.getFront(), "reading");
        String example = text(card.getBack(), "example");
        return Stream.of(reading.equals(word) ? "" : reading, example)
                .filter(note -> !note.isEmpty())
                .reduce((first, second) -> first + ". " + second)
                .orElse("");
    }

    private static String text(Map<String, Object> side, String key) {
        return side != null && side.get(key) instanceof String value ? value.strip() : "";
    }
}
