package com.sofiaibarra.turnos.booking;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sofiaibarra.turnos.classes.ClassView;
import com.sofiaibarra.turnos.classes.GymClass;
import com.sofiaibarra.turnos.classes.GymClassRepository;
import com.sofiaibarra.turnos.classes.ScheduleService;
import com.sofiaibarra.turnos.common.ApiException;
import com.sofiaibarra.turnos.user.User;
import com.sofiaibarra.turnos.user.UserRepository;

/**
 * Booking rules:
 * you cannot book a class that already started, book the same class twice, or take a spot in a full class;
 * you can cancel only up to {@code app.booking.cancel-limit} before the class starts.
 */
@Service
public class BookingService {

    private final BookingRepository bookings;
    private final GymClassRepository classes;
    private final UserRepository users;
    private final ScheduleService schedule;
    private final Clock clock;
    private final Duration cancelLimit;

    public BookingService(BookingRepository bookings, GymClassRepository classes, UserRepository users,
            ScheduleService schedule, Clock clock, @Value("${app.booking.cancel-limit}") Duration cancelLimit) {
        this.bookings = bookings;
        this.classes = classes;
        this.users = users;
        this.schedule = schedule;
        this.clock = clock;
        this.cancelLimit = cancelLimit;
    }

    @Transactional
    public ClassView book(Long userId, Long classId) {
        // Lock the class first so the spot count below cannot change under us.
        GymClass gymClass = classes.findByIdForUpdate(classId)
                .orElseThrow(() -> ApiException.notFound("La clase no existe"));
        Instant now = clock.instant();
        if (!gymClass.getStartsAt().isAfter(now)) {
            throw ApiException.rule("Esta clase ya empezó");
        }
        if (bookings.existsByUserIdAndGymClassId(userId, classId)) {
            throw ApiException.conflict("Ya tenés un lugar en esta clase");
        }
        if (bookings.countByGymClassId(classId) >= gymClass.getCapacity()) {
            throw ApiException.conflict("La clase está completa");
        }
        User user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Tu sesión ya no es válida, volvé a ingresar"));
        bookings.save(new Booking(user, gymClass, now));
        return schedule.view(gymClass, userId);
    }

    @Transactional
    public void cancel(Long userId, Long classId) {
        Booking booking = bookings.findByUserIdAndGymClassId(userId, classId)
                .orElseThrow(() -> ApiException.notFound("No tenés un lugar en esta clase"));
        Instant deadline = booking.getGymClass().getStartsAt().minus(cancelLimit);
        if (clock.instant().isAfter(deadline)) {
            throw ApiException.rule("Solo podés cancelar hasta " + cancelLimit.toHours() + " horas antes de la clase");
        }
        bookings.delete(booking);
    }

    @Transactional(readOnly = true)
    public List<ClassView> upcoming(Long userId) {
        List<GymClass> mine = bookings.findUpcomingForUser(userId, clock.instant()).stream()
                .map(Booking::getGymClass)
                .toList();
        return schedule.views(mine, userId);
    }
}
