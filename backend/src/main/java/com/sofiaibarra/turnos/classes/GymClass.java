package com.sofiaibarra.turnos.classes;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A class on the box schedule, with a fixed number of spots. */
@Entity
@Table(name = "gym_classes")
public class GymClass {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(nullable = false, length = 60)
    private String coach;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(nullable = false)
    private int capacity;

    protected GymClass() {
    }

    public GymClass(String name, String coach, Instant startsAt, int durationMinutes, int capacity) {
        update(name, coach, startsAt, durationMinutes, capacity);
    }

    public void update(String name, String coach, Instant startsAt, int durationMinutes, int capacity) {
        this.name = name;
        this.coach = coach;
        this.startsAt = startsAt;
        this.durationMinutes = durationMinutes;
        this.capacity = capacity;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getCoach() { return coach; }
    public Instant getStartsAt() { return startsAt; }
    public int getDurationMinutes() { return durationMinutes; }
    public int getCapacity() { return capacity; }
}
