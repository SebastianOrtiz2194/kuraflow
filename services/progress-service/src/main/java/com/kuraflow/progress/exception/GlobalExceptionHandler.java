package com.kuraflow.progress.exception;

import com.kuraflow.shared.dto.ApiErrorResponse;
import com.kuraflow.shared.web.ApiExceptionHandler;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ApiExceptionHandler {

    @ExceptionHandler({LessonNotFoundException.class, FlashcardNotFoundException.class})
    public ResponseEntity<ApiErrorResponse> handleContentNotFound(RuntimeException ex, HttpServletRequest request) {
        log.warn("Rejected progress: {}", ex.getMessage());
        return error(HttpStatus.NOT_FOUND, ex.getMessage(), request);
    }

    @ExceptionHandler(ContentUnavailableException.class)
    public ResponseEntity<ApiErrorResponse> handleContentUnavailable(ContentUnavailableException ex, HttpServletRequest request) {
        log.error("content-service did not answer", ex);
        return error(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), request);
    }
}
