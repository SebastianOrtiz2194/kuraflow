package com.kuraflow.progress.exception;

import java.util.UUID;

public class LessonNotFoundException extends RuntimeException {

    public LessonNotFoundException(UUID lessonId) {
        super("Lesson not found: " + lessonId);
    }
}
