package com.kuraflow.content.service.seeder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuraflow.content.dto.seed.SeedDataDto;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import static org.assertj.core.api.Assertions.assertThat;

class SeedDataTest {

    @Test
    @DisplayName("Every seeded lesson has a short title and a sign that fit, and no two lessons in a level share a sign")
    void everyLessonHasAShortTitleAndASign() throws IOException {
        levels().forEach((file, level) -> {
            List<SeedDataDto.LessonDto> lessons = level.getModules().stream()
                    .flatMap(module -> module.getLessons().stream())
                    .toList();
            int longestSign = level.getLanguageCode().equals("ja") ? 2 : 6;

            assertThat(lessons).as(file).hasSize(11).allSatisfy(lesson -> {
                assertThat(lesson.getShortTitle()).as(lesson.getTitle()).isNotBlank().hasSizeLessThanOrEqualTo(12);
                assertThat(lesson.getSign()).as(lesson.getTitle()).isNotBlank().hasSizeLessThanOrEqualTo(longestSign);
            });
            assertThat(lessons).as(file).extracting(SeedDataDto.LessonDto::getSign).doesNotHaveDuplicates();
        });
    }

    @Test
    @DisplayName("Every seeded flashcard has text on both sides")
    void everyFlashcardHasTextOnBothSides() throws IOException {
        levels().forEach((file, level) -> level.getModules().stream()
                .flatMap(module -> module.getFlashcardDecks().stream())
                .forEach(deck -> assertThat(deck.getFlashcards()).as(file + ", " + deck.getTitle())
                        .isNotEmpty()
                        .allSatisfy(card -> {
                            assertThat((String) card.getFront().get("text")).isNotBlank();
                            assertThat((String) card.getBack().get("text")).isNotBlank();
                        })));
    }

    private static Map<String, SeedDataDto> levels() throws IOException {
        Resource[] files = new PathMatchingResourcePatternResolver().getResources("classpath:seed-data/*.json");
        assertThat(files).hasSize(8);

        Map<String, SeedDataDto> levels = new TreeMap<>();
        for (Resource file : files) {
            levels.put(file.getFilename(), new ObjectMapper().readValue(file.getInputStream(), SeedDataDto.class));
        }
        return levels;
    }
}
