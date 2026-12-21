package com.sofiaibarra.turnos.classes;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sofiaibarra.turnos.booking.BookingRepository;
import com.sofiaibarra.turnos.common.ApiException;

@Service
public class ScheduleService {

    private final GymClassRepository classes;
    private final BookingRepository bookings;
    private final Clock clock;

    public ScheduleService(GymClassRepository classes, BookingRepository bookings, Clock clock) {
        this.classes = classes;
        this.bookings = bookings;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ClassView> between(Instant from, Instant to, Long userId) {
        return views(classes.findByStartsAtGreaterThanEqualAndStartsAtLessThanOrderByStartsAtAsc(from, to), userId);
    }

    /** Builds views for many classes with two queries, not two per class. */
    @Transactional(readOnly = true)
    public List<ClassView> views(List<GymClass> list, Long userId) {
        if (list.isEmpty()) {
            return List.of();
        }
        List<Long> ids = list.stream().map(GymClass::getId).toList();
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : bookings.countByClassIds(ids)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        Set<Long> mine = userId == null ? Set.of() : new HashSet<>(bookings.findClassIdsBookedBy(userId, ids));
        return list.stream()
                .map(c -> ClassView.of(c, counts.getOrDefault(c.getId(), 0L), mine.contains(c.getId())))
                .toList();
    }

    public ClassView view(GymClass gymClass, Long userId) {
        return views(List.of(gymClass), userId).getFirst();
    }

    @Transactional
    public ClassView create(ClassRequest r) {
        requireFuture(r.startsAt());
        GymClass saved = classes.save(new GymClass(r.name().trim(), r.coach().trim(), r.startsAt(),
                r.durationMinutes(), r.capacity()));
        return view(saved, null);
    }

    @Transactional
    public ClassView update(Long id, ClassRequest r) {
        GymClass c = classes.findByIdForUpdate(id).orElseThrow(ScheduleService::notFound);
        long booked = bookings.countByGymClassId(id);
        if (r.capacity() < booked) {
            throw ApiException.rule("Ya hay " + booked + " personas anotadas: el cupo no puede ser menor");
        }
        if (!r.startsAt().equals(c.getStartsAt())) {
            requireFuture(r.startsAt());
        }
        c.update(r.name().trim(), r.coach().trim(), r.startsAt(), r.durationMinutes(), r.capacity());
        return view(c, null);
    }

    @Transactional
    public void delete(Long id) {
        GymClass c = classes.findById(id).orElseThrow(ScheduleService::notFound);
        bookings.deleteByGymClassId(id);
        classes.delete(c);
    }

    @Transactional(readOnly = true)
    public List<AttendeeView> attendees(Long id) {
        if (!classes.existsById(id)) {
            throw notFound();
        }
        return bookings.findAttendees(id).stream()
                .map(b -> new AttendeeView(b.getUser().getId(), b.getUser().getName(), b.getUser().getEmail(),
                        b.getCreatedAt()))
                .toList();
    }

    private void requireFuture(Instant startsAt) {
        if (!startsAt.isAfter(clock.instant())) {
            throw ApiException.rule("La clase tiene que ser en el futuro");
        }
    }

    static ApiException notFound() {
        return ApiException.notFound("La clase no existe");
    }
}
