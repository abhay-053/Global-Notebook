package com.globalnotebook.backend.exception;

public class InvalidProcessingResponseException extends RuntimeException {
    public InvalidProcessingResponseException(String message) {
        super(message);
    }

    public InvalidProcessingResponseException(String message, Throwable cause) {
        super(message, cause);
    }
}
