package com.kuraflow.progress.exception;

public class LessonCatalogUnavailableException extends RuntimeException {

    public LessonCatalogUnavailableException(Throwable cause) {
        super("Lessons can't be checked right now. Try again in a moment.", cause);
    }
}
