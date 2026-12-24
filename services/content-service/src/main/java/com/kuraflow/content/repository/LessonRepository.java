package com.kuraflow.content.repository;

import com.kuraflow.content.entity.Lesson;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LessonRepository extends JpaRepository<Lesson, UUID> {
    Page<Lesson> findByModuleId(UUID moduleId, Pageable pageable);

    List<Lesson> findByModuleId(UUID moduleId);

    List<Lesson> findByModule_Level_Id(UUID levelId);

    List<Lesson> findByModule_Level_IdAndSignIsNull(UUID levelId);

    List<Lesson> findByTitleContainingIgnoreCase(String title);

    List<Lesson> findByModule_Level_Language_IdOrderBySortOrder(UUID languageId);

    @Query("SELECT l.id FROM Lesson l WHERE l.module.id = :moduleId")
    List<UUID> findIdsByModule(UUID moduleId);

    @Query("SELECT l.id FROM Lesson l WHERE l.module.level.id = :levelId")
    List<UUID> findIdsByLevel(UUID levelId);
}
