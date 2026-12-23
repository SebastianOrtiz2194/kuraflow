package com.kuraflow.auth.exception;

public class InvalidResetTokenException extends RuntimeException {
    public InvalidResetTokenException() {
        super("This link was already used or has expired");
    }
}
