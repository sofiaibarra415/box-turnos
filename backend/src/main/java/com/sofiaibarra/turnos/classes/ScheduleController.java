package com.sofiaibarra.turnos.classes;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sofiaibarra.turnos.auth.CurrentUser;
import com.sofiaibarra.turnos.booking.BookingService;

@RestController
@RequestMapping("/api/classes")
public class ScheduleController {

    /** The box is in Buenos Aires: "a day" on the schedule is a day there. */
    public static final ZoneId BOX_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");

    private final ScheduleService schedule;
    private final BookingService bookings;
    private final Clock clock;

    public ScheduleController(ScheduleService schedule, BookingService bookings, Clock clock) {
        this.schedule = schedule;
        this.bookings = bookings;
        this.clock = clock;
    }

    /** Public: anyone can see the schedule. Signed in, it also says which classes are yours. */
    @GetMapping
    public List<ClassView> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(defaultValue = "7") int days,
            @AuthenticationPrincipal Jwt jwt) {
        LocalDate start = from != null ? from : LocalDate.now(clock.withZone(BOX_ZONE));
        int span = Math.clamp(days, 1, 31);
        return schedule.between(start.atStartOfDay(BOX_ZONE).toInstant(),
                start.plusDays(span).atStartOfDay(BOX_ZONE).toInstant(), CurrentUser.id(jwt));
    }

    @PostMapping("/{id}/booking")
    @ResponseStatus(HttpStatus.CREATED)
    public ClassView book(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return bookings.book(CurrentUser.id(jwt), id);
    }

    @DeleteMapping("/{id}/booking")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        bookings.cancel(CurrentUser.id(jwt), id);
    }
}
