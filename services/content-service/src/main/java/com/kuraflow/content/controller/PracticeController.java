package com.kuraflow.content.controller;

import com.kuraflow.content.dto.LessonContentResponse;
import com.kuraflow.content.service.PracticeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/content/practice")
@RequiredArgsConstructor
@Tag(name = "Practice API", description = "Mixed exercises from lessons that the learner knows")
public class PracticeController {

    private final PracticeService practiceService;

    @GetMapping
    @Operation(summary = "Get random exercises and words from these lessons")
    public ResponseEntity<List<LessonContentResponse>> pickExercises(
            @RequestParam Set<UUID> lessonIds,
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(practiceService.pickExercises(lessonIds, limit));
    }
}
