package com.debtbridge.backend.common;

import java.time.OffsetDateTime;
import java.util.Map;

public record ErrorResponse(
        OffsetDateTime timestamp,
        int status,
        String errorCode,
        String message,
        Map<String, String> fieldErrors
) {
    public static ErrorResponse of(int status, String errorCode, String message) {
        return new ErrorResponse(OffsetDateTime.now(), status, errorCode, message, Map.of());
    }

    public static ErrorResponse of(int status, String errorCode, String message, Map<String, String> fieldErrors) {
        return new ErrorResponse(OffsetDateTime.now(), status, errorCode, message, fieldErrors);
    }
}
