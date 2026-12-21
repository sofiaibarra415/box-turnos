package com.sofiaibarra.turnos.classes;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface GymClassRepository extends JpaRepository<GymClass, Long> {

    List<GymClass> findByStartsAtGreaterThanEqualAndStartsAtLessThanOrderByStartsAtAsc(Instant from, Instant to);

    boolean existsByStartsAtGreaterThanEqualAndStartsAtLessThan(Instant from, Instant to);

    /**
     * Locks the class row so two people cannot take the last spot at the same time.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from GymClass c where c.id = :id")
    Optional<GymClass> findByIdForUpdate(@Param("id") Long id);
}
