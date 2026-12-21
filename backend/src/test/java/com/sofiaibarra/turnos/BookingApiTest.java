package com.sofiaibarra.turnos;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.sofiaibarra.turnos.booking.BookingRepository;
import com.sofiaibarra.turnos.classes.GymClass;
import com.sofiaibarra.turnos.classes.GymClassRepository;
import com.sofiaibarra.turnos.user.Role;
import com.sofiaibarra.turnos.user.User;
import com.sofiaibarra.turnos.user.UserRepository;

@SpringBootTest(properties = "app.seed.enabled=false")
@AutoConfigureMockMvc
@Import(BookingApiTest.FixedClock.class)
class BookingApiTest {

    /** A Monday at 12:00 UTC (09:00 in Buenos Aires). */
    static final Instant NOW = Instant.parse("2030-03-04T12:00:00Z");

    @TestConfiguration
    static class FixedClock {
        @Bean
        @Primary
        Clock testClock() {
            return Clock.fixed(NOW, ZoneOffset.UTC);
        }
    }

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired GymClassRepository classes;
    @Autowired BookingRepository bookings;
    @Autowired PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDatabase() {
        bookings.deleteAllInBatch();
        classes.deleteAllInBatch();
        users.deleteAllInBatch();
    }

    // ---------- booking rules ----------

    @Test
    void memberBooksAClassAndSeesItInTheirBookings() throws Exception {
        String token = register("Ana", "ana@test.com");
        long classId = classAt(NOW.plus(Duration.ofHours(5)), 12);

        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookedByMe").value(true))
                .andExpect(jsonPath("$.booked").value(1))
                .andExpect(jsonPath("$.spotsLeft").value(11));

        mvc.perform(withToken(get("/api/me/bookings"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(classId));
    }

    @Test
    void cannotBookTheSameClassTwice() throws Exception {
        String token = register("Ana", "ana@test.com");
        long classId = classAt(NOW.plus(Duration.ofHours(5)), 12);
        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), token)).andExpect(status().isCreated());

        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya tenés un lugar en esta clase"));
    }

    @Test
    void cannotBookAFullClass() throws Exception {
        long classId = classAt(NOW.plus(Duration.ofHours(5)), 1);
        String first = register("Ana", "ana@test.com");
        String second = register("Beto", "beto@test.com");
        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), first)).andExpect(status().isCreated());

        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), second))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("La clase está completa"));
    }

    @Test
    void cannotBookAClassThatAlreadyStarted() throws Exception {
        String token = register("Ana", "ana@test.com");
        long classId = classAt(NOW.minus(Duration.ofMinutes(10)), 12);

        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), token))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.detail").value("Esta clase ya empezó"));
    }

    @Test
    void canCancelUpToTwoHoursBefore() throws Exception {
        String token = register("Ana", "ana@test.com");
        long soon = classAt(NOW.plus(Duration.ofMinutes(90)), 12);
        long later = classAt(NOW.plus(Duration.ofHours(3)), 12);
        mvc.perform(withToken(post("/api/classes/" + soon + "/booking"), token)).andExpect(status().isCreated());
        mvc.perform(withToken(post("/api/classes/" + later + "/booking"), token)).andExpect(status().isCreated());

        mvc.perform(withToken(delete("/api/classes/" + soon + "/booking"), token))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.detail").value("Solo podés cancelar hasta 2 horas antes de la clase"));
        mvc.perform(withToken(delete("/api/classes/" + later + "/booking"), token))
                .andExpect(status().isNoContent());

        mvc.perform(withToken(get("/api/me/bookings"), token))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(soon));
    }

    @Test
    void scheduleIsPublicAndShowsSpotsLeft() throws Exception {
        long classId = classAt(NOW.plus(Duration.ofHours(5)), 10);
        String token = register("Ana", "ana@test.com");
        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), token)).andExpect(status().isCreated());

        mvc.perform(get("/api/classes").param("from", "2030-03-04").param("days", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].spotsLeft").value(9))
                .andExpect(jsonPath("$[0].bookedByMe").value(false));

        mvc.perform(withToken(get("/api/classes").param("from", "2030-03-04").param("days", "1"), token))
                .andExpect(jsonPath("$[0].bookedByMe").value(true));
    }

    @Test
    void bookingNeedsASignedInUser() throws Exception {
        long classId = classAt(NOW.plus(Duration.ofHours(5)), 10);
        mvc.perform(post("/api/classes/" + classId + "/booking")).andExpect(status().isUnauthorized());
    }

    // ---------- accounts ----------

    @Test
    void registrationValidatesAndRejectsDuplicates() throws Exception {
        mvc.perform(json(post("/api/auth/register"), "{\"name\":\"Ana\",\"email\":\"no-es-un-email\",\"password\":\"12345678\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El email no es válido"));

        register("Ana", "ana@test.com");
        mvc.perform(json(post("/api/auth/register"), "{\"name\":\"Ana\",\"email\":\"ANA@test.com\",\"password\":\"12345678\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void loginRejectsAWrongPassword() throws Exception {
        register("Ana", "ana@test.com");
        mvc.perform(json(post("/api/auth/login"), "{\"email\":\"ana@test.com\",\"password\":\"otra-clave\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Email o contraseña incorrectos"));
    }

    // ---------- admin ----------

    @Test
    void onlyAdminsManageTheSchedule() throws Exception {
        String member = register("Ana", "ana@test.com");
        String body = classJson(NOW.plus(Duration.ofDays(1)), 12);

        mvc.perform(json(post("/api/admin/classes"), body)).andExpect(status().isUnauthorized());
        mvc.perform(withToken(json(post("/api/admin/classes"), body), member)).andExpect(status().isForbidden());
        mvc.perform(withToken(json(post("/api/admin/classes"), body), adminToken()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.spotsLeft").value(12));
    }

    @Test
    void capacityCannotDropBelowPeopleAlreadyBooked() throws Exception {
        long classId = classAt(NOW.plus(Duration.ofHours(5)), 5);
        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), register("Ana", "ana@test.com")));
        mvc.perform(withToken(post("/api/classes/" + classId + "/booking"), register("Beto", "beto@test.com")));
        String admin = adminToken();

        mvc.perform(withToken(json(put("/api/admin/classes/" + classId), classJson(NOW.plus(Duration.ofHours(5)), 1)), admin))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.detail").value("Ya hay 2 personas anotadas: el cupo no puede ser menor"));

        mvc.perform(withToken(get("/api/admin/classes/" + classId + "/attendees"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].name").value("Ana"));
    }

    @Test
    void adminCannotCreateAClassInThePast() throws Exception {
        mvc.perform(withToken(json(post("/api/admin/classes"), classJson(NOW.minus(Duration.ofHours(1)), 12)), adminToken()))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.detail").value("La clase tiene que ser en el futuro"));
    }

    // ---------- helpers ----------

    private String register(String name, String email) throws Exception {
        String body = "{\"name\":\"" + name + "\",\"email\":\"" + email + "\",\"password\":\"12345678\"}";
        String response = mvc.perform(json(post("/api/auth/register"), body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    private String adminToken() throws Exception {
        users.save(new User("Coach", "coach@test.com", passwordEncoder.encode("12345678"), Role.ADMIN, NOW));
        String response = mvc.perform(json(post("/api/auth/login"), "{\"email\":\"coach@test.com\",\"password\":\"12345678\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    private long classAt(Instant startsAt, int capacity) {
        return classes.save(new GymClass("CrossFit", "Caro", startsAt, 60, capacity)).getId();
    }

    private static String classJson(Instant startsAt, int capacity) {
        return "{\"name\":\"CrossFit\",\"coach\":\"Caro\",\"startsAt\":\"" + startsAt
                + "\",\"durationMinutes\":60,\"capacity\":" + capacity + "}";
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private static MockHttpServletRequestBuilder withToken(MockHttpServletRequestBuilder request, String token) {
        return request.header("Authorization", "Bearer " + token);
    }
}
