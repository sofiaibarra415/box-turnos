package com.sofiaibarra.turnos.classes;

import java.time.Instant;

/** A class as the schedule shows it: how full it is and whether you are in. */
public record ClassView(
        Long id,
        String name,
        String coach,
        Instant startsAt,
        int durationMinutes,
        int capacity,
        long booked,
        long spotsLeft,
        boolean bookedByMe) {

    public static ClassView of(GymClass c, long booked, boolean bookedByMe) {
        return new ClassView(c.getId(), c.getName(), c.getCoach(), c.getStartsAt(), c.getDurationMinutes(),
                c.getCapacity(), booked, Math.max(0, c.getCapacity() - booked), bookedByMe);
    }
}
