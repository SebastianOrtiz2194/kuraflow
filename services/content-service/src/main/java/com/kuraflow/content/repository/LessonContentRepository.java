package com.kuraflow.content.repository;

import com.kuraflow.content.entity.LessonContent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface LessonContentRepository extends JpaRepository<LessonContent, UUID> {
    List<LessonContent> findByLessonIdOrderBySortOrderAsc(UUID lessonId);

    @Query(nativeQuery = true, value = """
            SELECT * FROM lesson_content WHERE lesson_id IN (:lessonIds) AND content_type LIKE 'QUIZ%' ORDER BY random() LIMIT :limit
            """)
    List<LessonContent> findRandomExercises(Collection<UUID> lessonIds, int limit);
}
