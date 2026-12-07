package com.smartdevlab.repository;

import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.reservation.ReservationStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByStudentIdOrderByStartTimeDesc(Long studentId);

    List<Reservation> findAllByOrderByStartTimeDesc();

    List<Reservation> findByStatusOrderByStartTimeDesc(ReservationStatus status);

    /** True when another booking of the same equipment overlaps [start, end). */
    @Query("select count(r) > 0 from Reservation r where r.equipment.id = :equipmentId and r.status in :statuses "
            + "and r.startTime < :end and r.endTime > :start")
    boolean existsOverlap(@Param("equipmentId") Long equipmentId, @Param("statuses") Collection<ReservationStatus> statuses,
                          @Param("start") Instant start, @Param("end") Instant end);

    boolean existsByEquipmentIdAndStatus(Long equipmentId, ReservationStatus status);

    boolean existsByEquipmentIdAndStatusIn(Long equipmentId, Collection<ReservationStatus> statuses);

    boolean existsByStudentIdAndStatus(Long studentId, ReservationStatus status);

    List<Reservation> findByEquipmentIdAndStatusInAndEndTimeAfterOrderByStartTimeAsc(
            Long equipmentId, Collection<ReservationStatus> statuses, Instant after);

    List<Reservation> findByEquipmentIdAndStatus(Long equipmentId, ReservationStatus status);

    /** Slots that have started but are not over yet. */
    List<Reservation> findByStatusAndStartTimeLessThanEqualAndEndTimeGreaterThan(
            ReservationStatus status, Instant start, Instant end);

    List<Reservation> findByStatusAndEndTimeLessThanEqual(ReservationStatus status, Instant end);

    long countByStatus(ReservationStatus status);
}
