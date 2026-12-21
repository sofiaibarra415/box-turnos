package com.sofiaibarra.turnos.common;

import org.springframework.http.HttpStatus;

/** An error with a message meant for the person using the app. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }

    public static ApiException notFound(String message) {
        return new ApiException(HttpStatus.NOT_FOUND, message);
    }

    public static ApiException conflict(String message) {
        return new ApiException(HttpStatus.CONFLICT, message);
    }

    /** The request is well formed but breaks a booking rule. */
    public static ApiException rule(String message) {
        return new ApiException(HttpStatus.valueOf(422), message);
    }

    public static ApiException unauthorized(String message) {
        return new ApiException(HttpStatus.UNAUTHORIZED, message);
    }
}
