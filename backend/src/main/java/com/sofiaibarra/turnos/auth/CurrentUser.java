package com.sofiaibarra.turnos.auth;

import org.springframework.security.oauth2.jwt.Jwt;

/** Reads the signed-in user's id from the token. */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static Long id(Jwt jwt) {
        return jwt == null ? null : Long.valueOf(jwt.getSubject());
    }
}
