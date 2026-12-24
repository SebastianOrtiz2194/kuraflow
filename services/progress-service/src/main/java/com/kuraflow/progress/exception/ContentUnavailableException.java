package com.kuraflow.progress.exception;

public class ContentUnavailableException extends RuntimeException {

    public ContentUnavailableException(String content, Throwable cause) {
        super(content + " can't be checked right now. Try again in a moment.", cause);
    }
}
