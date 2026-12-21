package com.sofiaibarra.turnos.config;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import com.sofiaibarra.turnos.booking.Booking;
import com.sofiaibarra.turnos.booking.BookingRepository;
import com.sofiaibarra.turnos.classes.GymClass;
import com.sofiaibarra.turnos.classes.GymClassRepository;
import com.sofiaibarra.turnos.user.Role;
import com.sofiaibarra.turnos.user.User;
import com.sofiaibarra.turnos.user.UserRepository;

import static com.sofiaibarra.turnos.classes.ScheduleController.BOX_ZONE;

/**
 * Demo data so the public site always has something to try:
 * two demo accounts, a few members, and two weeks of classes that are topped up every night.
 * Turn it off with SEED_DEMO_DATA=false.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DemoDataSeeder {

    public static final String DEMO_PASSWORD = "demo1234";
    public static final String DEMO_MEMBER = "alumno@box.demo";
    public static final String DEMO_ADMIN = "coach@box.demo";

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final int DAYS_AHEAD = 14;
    private static final String[] COACHES = {"Caro", "Lucas", "Nico", "Juli"};
    private static final String[] MEMBERS = {
            "Martina Gómez", "Tomás Díaz", "Lucía Fernández", "Mateo Romero", "Valentina Sosa",
            "Joaquín Ruiz", "Camila Torres", "Benjamín Álvarez", "Sofía Medina", "Facundo Herrera",
            "Agustina Castro", "Santiago Rojas", "Micaela Vega", "Ignacio Molina"};

    private record Slot(LocalTime time, String name, int capacity) {}

    private static final List<Slot> WEEKDAY = List.of(
            new Slot(LocalTime.of(7, 0), "CrossFit", 12),
            new Slot(LocalTime.of(8, 15), "CrossFit", 12),
            new Slot(LocalTime.of(12, 30), "Open Box", 10),
            new Slot(LocalTime.of(18, 0), "CrossFit", 12),
            new Slot(LocalTime.of(19, 15), "Halterofilia", 8),
            new Slot(LocalTime.of(20, 30), "CrossFit", 12));

    private static final List<Slot> SATURDAY = List.of(
            new Slot(LocalTime.of(9, 0), "CrossFit", 12),
            new Slot(LocalTime.of(10, 30), "Team WOD", 16));

    private final UserRepository users;
    private final GymClassRepository classes;
    private final BookingRepository bookings;
    private final PasswordEncoder passwordEncoder;
    private final TransactionTemplate tx;
    private final Clock clock;

    public DemoDataSeeder(UserRepository users, GymClassRepository classes, BookingRepository bookings,
            PasswordEncoder passwordEncoder, TransactionTemplate tx, Clock clock) {
        this.users = users;
        this.classes = classes;
        this.bookings = bookings;
        this.passwordEncoder = passwordEncoder;
        this.tx = tx;
        this.clock = clock;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        tx.executeWithoutResult(status -> {
            seedUsers();
            fillSchedule();
        });
    }

    @Scheduled(cron = "0 0 3 * * *", zone = "America/Argentina/Buenos_Aires")
    public void nightly() {
        tx.executeWithoutResult(status -> fillSchedule());
    }

    private void seedUsers() {
        if (users.count() > 0) {
            return;
        }
        String hash = passwordEncoder.encode(DEMO_PASSWORD);
        users.save(new User("Coach Demo", DEMO_ADMIN, hash, Role.ADMIN, clock.instant()));
        users.save(new User("Alumno Demo", DEMO_MEMBER, hash, Role.MEMBER, clock.instant()));
        for (String name : MEMBERS) {
            String email = name.toLowerCase()
                    .replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u")
                    .replace(' ', '.') + "@box.demo";
            users.save(new User(name, email, hash, Role.MEMBER, clock.instant()));
        }
        log.info("Demo accounts created: {} and {} (password {})", DEMO_MEMBER, DEMO_ADMIN, DEMO_PASSWORD);
    }

    /** Adds classes for each upcoming day that has none, with some spots already taken. */
    private void fillSchedule() {
        List<User> members = users.findAll().stream()
                .filter(u -> u.getRole() == Role.MEMBER && !u.getEmail().equals(DEMO_MEMBER))
                .toList();
        LocalDate today = LocalDate.now(clock.withZone(BOX_ZONE));
        int created = 0;
        for (int i = 0; i < DAYS_AHEAD; i++) {
            LocalDate day = today.plusDays(i);
            List<Slot> slots = switch (day.getDayOfWeek()) {
                case SUNDAY -> List.of();
                case SATURDAY -> SATURDAY;
                default -> WEEKDAY;
            };
            if (slots.isEmpty() || classes.existsByStartsAtGreaterThanEqualAndStartsAtLessThan(
                    day.atStartOfDay(BOX_ZONE).toInstant(), day.plusDays(1).atStartOfDay(BOX_ZONE).toInstant())) {
                continue;
            }
            Random random = new Random(day.toEpochDay());
            for (int s = 0; s < slots.size(); s++) {
                Slot slot = slots.get(s);
                String name = slot.name();
                if (name.equals("Halterofilia") && day.getDayOfWeek().getValue() % 2 == 0) {
                    name = "Gimnasia";
                }
                String coach = COACHES[(day.getDayOfWeek().getValue() + s) % COACHES.length];
                GymClass gymClass = classes.save(new GymClass(name, coach,
                        day.atTime(slot.time()).atZone(BOX_ZONE).toInstant(), 60, slot.capacity()));
                created++;
                // Between a quarter full and completely full, so the demo shows every state.
                int taken = Math.min(members.size(),
                        (int) Math.round(slot.capacity() * (0.25 + random.nextDouble() * 0.85)));
                taken = Math.min(taken, slot.capacity());
                List<User> shuffled = new ArrayList<>(members);
                Collections.shuffle(shuffled, random);
                for (User member : shuffled.subList(0, taken)) {
                    bookings.save(new Booking(member, gymClass, clock.instant()));
                }
            }
        }
        if (created > 0) {
            log.info("Demo schedule: added {} classes", created);
        }
    }
}
