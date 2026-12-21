package com.sofiaibarra.turnos.auth;

import com.sofiaibarra.turnos.user.UserView;

public record AuthResponse(String token, UserView user) {
}
