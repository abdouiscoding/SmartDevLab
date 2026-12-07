package com.smartdevlab.repository;

import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SessionRepository extends JpaRepository<Session, Long> {

    Optional<Session> findByReservationId(Long reservationId);

    List<Session> findByReservationStudentIdOrderByStartedAtDesc(Long studentId);

    List<Session> findAllByOrderByStartedAtDesc();

    List<Session> findByStatusAndReservationEndTimeLessThanEqual(SessionStatus status, Instant end);

    Optional<Session> findFirstByReservationEquipmentIdAndStatus(Long equipmentId, SessionStatus status);

    long countByStatus(SessionStatus status);
}
