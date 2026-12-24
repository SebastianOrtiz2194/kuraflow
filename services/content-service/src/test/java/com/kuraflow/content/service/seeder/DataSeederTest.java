package com.kuraflow.content.service.seeder;

import com.kuraflow.content.BaseIntegrationTest;
import com.kuraflow.content.entity.Lesson;
import com.kuraflow.content.repository.LessonRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@TestPropertySource(properties = "kuraflow.seed.enabled=true")
@DirtiesContext
class DataSeederTest extends BaseIntegrationTest {

    @Autowired
    private DataSeeder dataSeeder;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    @DisplayName("Lessons from before the signs existed get them on the next start, and nothing is added twice")
    void labelsExistingLessons() throws Exception {
        long lessons = lessonRepository.count();
        assertThat(lessons).isEqualTo(88);
        jdbcTemplate.update("UPDATE lessons SET sign = NULL, short_title = NULL");

        dataSeeder.run();

        assertThat(lessonRepository.count()).isEqualTo(lessons);
        assertThat(lessonRepository.findAll()).allSatisfy(lesson -> assertThat(lesson.getSign()).isNotBlank());
        Lesson food = lessonRepository.findByTitleContainingIgnoreCase("Food & Drink").get(0);
        assertThat(food.getSign()).isEqualTo("食");
        assertThat(food.getShortTitle()).isEqualTo("Food");
    }
}
