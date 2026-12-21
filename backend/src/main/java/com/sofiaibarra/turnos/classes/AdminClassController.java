package com.sofiaibarra.turnos.classes;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

/** Schedule management. Only ADMIN can reach /api/admin (see SecurityConfig). */
@RestController
@RequestMapping("/api/admin/classes")
public class AdminClassController {

    private final ScheduleService schedule;

    public AdminClassController(ScheduleService schedule) {
        this.schedule = schedule;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClassView create(@Valid @RequestBody ClassRequest request) {
        return schedule.create(request);
    }

    @PutMapping("/{id}")
    public ClassView update(@PathVariable Long id, @Valid @RequestBody ClassRequest request) {
        return schedule.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        schedule.delete(id);
    }

    @GetMapping("/{id}/attendees")
    public List<AttendeeView> attendees(@PathVariable Long id) {
        return schedule.attendees(id);
    }
}
