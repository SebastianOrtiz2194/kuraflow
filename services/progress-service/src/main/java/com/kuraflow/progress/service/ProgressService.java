package com.kuraflow.progress.service;

import com.kuraflow.progress.dto.LessonCompletionResponse;
import com.kuraflow.progress.dto.SaveProgressRequest;
import com.kuraflow.progress.entity.UserProgress;

import java.util.List;
import java.util.UUID;

public interface ProgressService {
    LessonCompletionResponse saveLessonProgress(UUID userId, UUID lessonId, SaveProgressRequest request);
    UserProgress getLessonProgress(UUID userId, UUID lessonId);
    List<UserProgress> getUserProgressList(UUID userId);
    void recordPractice(UUID userId);
}
