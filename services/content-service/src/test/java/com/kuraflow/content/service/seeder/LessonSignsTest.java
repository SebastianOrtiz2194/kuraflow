package com.kuraflow.content.service.seeder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuraflow.content.dto.seed.SeedDataDto;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import java.io.IOException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class LessonSignsTest {

    @Test
    @DisplayName("Every seeded lesson has a short title and a sign that fit, and no two lessons in a level share a sign")
    void everyLessonHasAShortTitleAndASign() throws IOException {
        Resource[] files = new PathMatchingResourcePatternResolver().getResources("classpath:seed-data/*.json");
        assertThat(files).hasSize(8);

        for (Resource file : files) {
            SeedDataDto level = new ObjectMapper().readValue(file.getInputStream(), SeedDataDto.class);
            List<SeedDataDto.LessonDto> lessons = level.getModules().stream()
                    .flatMap(module -> module.getLessons().stream())
                    .toList();
            int longestSign = level.getLanguageCode().equals("ja") ? 2 : 6;

            assertThat(lessons).as(file.getFilename()).hasSize(11).allSatisfy(lesson -> {
                assertThat(lesson.getShortTitle()).as(lesson.getTitle()).isNotBlank().hasSizeLessThanOrEqualTo(12);
                assertThat(lesson.getSign()).as(lesson.getTitle()).isNotBlank().hasSizeLessThanOrEqualTo(longestSign);
            });
            assertThat(lessons).as(file.getFilename()).extracting(SeedDataDto.LessonDto::getSign).doesNotHaveDuplicates();
        }
    }
}
