package com.sofiaibarra.turnos.classes;

import java.time.Instant;

public record AttendeeView(Long userId, String name, String email, Instant bookedAt) {
}
