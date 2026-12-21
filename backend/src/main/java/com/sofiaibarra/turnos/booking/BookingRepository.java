package com.sofiaibarra.turnos.booking;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    long countByGymClassId(Long classId);

    boolean existsByUserIdAndGymClassId(Long userId, Long classId);

    Optional<Booking> findByUserIdAndGymClassId(Long userId, Long classId);

    @Query("select b.gymClass.id, count(b) from Booking b where b.gymClass.id in :ids group by b.gymClass.id")
    List<Object[]> countByClassIds(@Param("ids") Collection<Long> ids);

    @Query("select b.gymClass.id from Booking b where b.user.id = :userId and b.gymClass.id in :ids")
    List<Long> findClassIdsBookedBy(@Param("userId") Long userId, @Param("ids") Collection<Long> ids);

    @Query("select b from Booking b join fetch b.gymClass c where b.user.id = :userId and c.startsAt >= :from order by c.startsAt")
    List<Booking> findUpcomingForUser(@Param("userId") Long userId, @Param("from") Instant from);

    @Query("select b from Booking b join fetch b.user where b.gymClass.id = :classId order by b.createdAt")
    List<Booking> findAttendees(@Param("classId") Long classId);

    @Modifying
    @Query("delete from Booking b where b.gymClass.id = :classId")
    void deleteByGymClassId(@Param("classId") Long classId);
}
