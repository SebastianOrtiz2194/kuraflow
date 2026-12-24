package com.kuraflow.shared.web;

import com.kuraflow.shared.dto.ApiErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;

/** The same answers in every service. Each one extends it with a {@code @RestControllerAdvice} and adds its own cases. */
public abstract class ApiExceptionHandler {

    private final Logger log = LoggerFactory.getLogger(getClass());

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalArgument(IllegalArgumentException ex, HttpServletRequest request) {
        log.warn("Bad request for {}: {}", request.getRequestURI(), ex.getMessage());
        return error(HttpStatus.BAD_REQUEST, ex.getMessage(), request);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, TypeMismatchException.class})
    public ResponseEntity<ApiErrorResponse> handleUnreadable(Exception ex, HttpServletRequest request) {
        return error(HttpStatus.BAD_REQUEST, "Malformed request", request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, String> errors = new HashMap<>();
        for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
            errors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }
        ApiErrorResponse body = body(HttpStatus.BAD_REQUEST, "Validation failed for one or more fields", request);
        body.setValidationErrors(errors);
        return ResponseEntity.badRequest().body(body);
    }

    /** Spring knows the right status for its own problems, like an unknown address or a missing parameter. The rest is our fault. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleAnythingElse(Exception ex, HttpServletRequest request) {
        if (ex instanceof ErrorResponse known) {
            boolean isUnknownAddress = known.getStatusCode().isSameCodeAs(HttpStatus.NOT_FOUND);
            return error(known.getStatusCode(), isUnknownAddress ? "There is nothing at this address" : known.getBody().getDetail(), request);
        }
        log.error("Unexpected error for {} {}", request.getMethod(), request.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong on our side", request);
    }

    protected static ResponseEntity<ApiErrorResponse> error(HttpStatusCode status, String message, HttpServletRequest request) {
        return ResponseEntity.status(status).body(body(status, message, request));
    }

    protected static ApiErrorResponse body(HttpStatusCode status, String message, HttpServletRequest request) {
        HttpStatus known = HttpStatus.resolve(status.value());
        return ApiErrorResponse.builder()
                .timestamp(OffsetDateTime.now())
                .status(status.value())
                .error(known == null ? null : known.getReasonPhrase())
                .message(message)
                .path(request.getRequestURI())
                .build();
    }
}
