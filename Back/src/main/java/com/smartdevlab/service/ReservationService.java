package com.smartdevlab.service;

import static com.smartdevlab.domain.reservation.ReservationStatus.*;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.common.NotFoundException;
import com.smartdevlab.config.AppProperties;
import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.EquipmentStatus;
import com.smartdevlab.domain.equipment.SoftwareImage;
import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.reservation.ReservationStatus;
import com.smartdevlab.domain.user.Student;
import com.smartdevlab.event.ReservationEvent;
import com.smartdevlab.repository.EquipmentRepository;
import com.smartdevlab.repository.ReservationRepository;
import com.smartdevlab.repository.SoftwareImageRepository;
import com.smartdevlab.repository.StudentRepository;
import com.smartdevlab.strategy.ReservationDraft;
import com.smartdevlab.strategy.ReservationStrategy;
import com.smartdevlab.web.dto.Dtos.ReservationDto;
import com.smartdevlab.web.dto.Dtos.ReservationRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CLASS DIAGRAM: ReservationController (checkAvailability(), verifyQuota(), saveReservation()).
 * web/ReservationController is the HTTP entry point, this service holds the logic from the diagram.
 */
@Service
@RequiredArgsConstructor
public class ReservationService {

    private static final List<ReservationStatus> BLOCKING = List.of(CONFIRMED, ACTIVE, OVERDUE);

    private final ReservationRepository reservations;
    private final StudentRepository students;
    private final EquipmentRepository equipmentRepo;
    private final SoftwareImageRepository images;
    private final List<ReservationStrategy> strategies; // every ReservationStrategy bean
    private final ApplicationEventPublisher events;
    private final AppProperties props;

    // ------------------------------------------------------------------ booking

    @Transactional
    public ReservationDto create(Long studentId, ReservationRequest req) {
        Student student = lockStudent(studentId);
        Equipment equipment = equipmentRepo.findByIdForUpdate(req.equipmentId())
                .orElseThrow(() -> new NotFoundException("Equipment not found"));
        SoftwareImage image = req.imageId() == null ? null
                : images.findById(req.imageId()).orElseThrow(() -> new NotFoundException("Image not found"));
        Instant now = Instant.now();
        Instant end = req.startTime().plusSeconds(Math.round(req.hours() * 3600));

        // STRATEGY PATTERN: the rules depend on the kind of equipment
        ReservationStrategy strategy = strategies.stream().filter(s -> s.supports(equipment)).findFirst()
                .orElseThrow(() -> new BusinessException("No booking rules exist for this kind of equipment."));
        strategy.validateReservation(new ReservationDraft(student, equipment, image, req.startTime(), req.hours()), now);

        checkAvailability(equipment, req.startTime(), end);
        verifyQuota(student, req.hours());
        Reservation saved = saveReservation(
                Reservation.create(student, equipment, image, req.startTime(), req.hours(), req.purpose()));

        events.publishEvent(new ReservationEvent(ReservationEvent.Type.CREATED, student, saved, null));
        return ReservationDto.from(saved, true);
    }

    /** checkAvailability() from the class diagram. */
    void checkAvailability(Equipment equipment, Instant start, Instant end) {
        if (reservations.existsByEquipmentIdAndStatus(equipment.getId(), OVERDUE)) {
            throw new BusinessException(equipment.getName() + " has not been returned yet.");
        }
        if (reservations.existsOverlap(equipment.getId(), BLOCKING, start, end)) {
            throw new BusinessException(equipment.getName() + " is already booked during that time. Try another slot.");
        }
    }

    /** verifyQuota() from the class diagram: freezes the hours when the balance allows it. */
    void verifyQuota(Student student, double hours) {
        student.reserve(hours);
    }

    /** saveReservation() from the class diagram. */
    Reservation saveReservation(Reservation reservation) {
        return reservations.save(reservation);
    }

    @Transactional(readOnly = true)
    public List<ReservationDto> mine(Long studentId) {
        return reservations.findByStudentIdOrderByStartTimeDesc(studentId).stream()
                .map(r -> ReservationDto.from(r, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationDto> all(ReservationStatus status) {
        var list = status == null ? reservations.findAllByOrderByStartTimeDesc()
                : reservations.findByStatusOrderByStartTimeDesc(status);
        return list.stream().map(r -> ReservationDto.from(r, false)).toList();
    }

    @Transactional
    public ReservationDto cancel(Long studentId, Long id) {
        Student student = lockStudent(studentId);
        Reservation r = owned(studentId, id);
        if (r.getStatus() != CONFIRMED) throw new BusinessException("Only upcoming reservations can be cancelled.");
        if (!r.getEquipment().isComputing() && !r.getEquipment().isLockerLocked()) {
            throw new BusinessException("Close the locker door before cancelling.");
        }
        r.setStatus(CANCELLED);
        r.setCancelledAt(Instant.now());
        student.releaseFrozen(r.getHours());
        events.publishEvent(new ReservationEvent(ReservationEvent.Type.CANCELLED, student, r, null));
        return ReservationDto.from(r, true);
    }

    // ------------------------------------------------------------------ smart locker flow

    /** Student.scanQRCode(): the QR code is scanned at the locker, the door unlocks. */
    @Transactional
    public ReservationDto scan(Long studentId, Long id, String qrCode) {
        Student student = lockStudent(studentId);
        Reservation r = owned(studentId, id);
        Equipment e = r.getEquipment();
        Instant now = Instant.now();

        requirePhysical(e);
        if (r.getStatus() != CONFIRMED) throw new BusinessException("This reservation is not waiting for pick-up.");
        if (now.isBefore(r.getStartTime().minus(Duration.ofMinutes(15)))) {
            throw new BusinessException("Too early: the locker opens 15 minutes before your slot.");
        }
        if (!student.scanQRCode(r, qrCode)) throw new BusinessException("This QR code does not match the reservation.");

        e.unlock();
        events.publishEvent(new ReservationEvent(ReservationEvent.Type.LOCKER_OPENED, student, r, null));
        return ReservationDto.from(r, true);
    }

    /** The equipment was taken and the door closed: the loan countdown starts. */
    @Transactional
    public ReservationDto pickup(Long studentId, Long id) {
        Student student = lockStudent(studentId);
        Reservation r = owned(studentId, id);
        Equipment e = r.getEquipment();

        requirePhysical(e);
        if (r.getStatus() != CONFIRMED || e.isLockerLocked()) {
            throw new BusinessException("Unlock the locker with your QR code first.");
        }
        e.lock();
        e.setStatus(EquipmentStatus.IN_USE);
        r.setStatus(ACTIVE);
        r.setPickedUpAt(Instant.now());
        events.publishEvent(new ReservationEvent(ReservationEvent.Type.LOAN_STARTED, student, r, null));
        return ReservationDto.from(r, true);
    }

    /** Student.validateReturn(): the student puts the equipment back and confirms on the locker screen. */
    @Transactional
    public ReservationDto returnEquipment(Long studentId, Long id) {
        Student student = lockStudent(studentId);
        Reservation r = owned(studentId, id);
        Equipment e = r.getEquipment();
        Instant now = Instant.now();

        requirePhysical(e);
        boolean wasOverdue = r.getStatus() == OVERDUE;
        student.validateReturn(r, now); // -> Reservation.registerReturn(), status COMPLETED

        Instant from = r.getPickedUpAt() != null ? r.getPickedUpAt() : r.getStartTime();
        double used = wasOverdue ? r.getHours() : r.usedHours(from, now);
        student.consume(r.getHours(), used);
        e.lock();
        e.setStatus(EquipmentStatus.AVAILABLE);
        if (!reservations.existsByStudentIdAndStatus(studentId, OVERDUE)) student.unblock();

        String detail = wasOverdue ? "It was returned late: the penalty stays on your quota, new reservations are open again."
                : String.format("%.1f h were used, the rest of the frozen hours were given back.", used);
        events.publishEvent(new ReservationEvent(ReservationEvent.Type.RETURNED, student, r, detail));
        return ReservationDto.from(r, true);
    }

    // ------------------------------------------------------------------ scheduled lifecycle (see LifecycleScheduler)

    /** Slots that ended without being used: the frozen hours go back to the student. */
    @Transactional
    public int expireMissed() {
        List<Reservation> missed = reservations.findByStatusAndEndTimeLessThanEqual(CONFIRMED, Instant.now());
        for (Reservation r : missed) {
            r.setStatus(EXPIRED);
            r.getStudent().releaseFrozen(r.getHours());
            if (!r.getEquipment().isComputing()) r.getEquipment().lock();
            events.publishEvent(new ReservationEvent(ReservationEvent.Type.EXPIRED, r.getStudent(), r, null));
        }
        return missed.size();
    }

    /** Loans not returned on time: block the student and apply the penalty to the hour quota. */
    @Transactional
    public int flagOverdueLoans() {
        double penalty = props.quota().penaltyHours();
        List<Reservation> late = reservations.findByStatusAndEndTimeLessThanEqual(ACTIVE, Instant.now()).stream()
                .filter(r -> !r.getEquipment().isComputing()).toList();
        for (Reservation r : late) {
            r.setStatus(OVERDUE);
            r.getStudent().applyPenalty(penalty);
            events.publishEvent(new ReservationEvent(ReservationEvent.Type.OVERDUE, r.getStudent(), r,
                    String.format("Your account is blocked and %.1f h were removed from your quota until it is returned.", penalty)));
        }
        return late.size();
    }

    /** Used by the administrator when a piece of equipment is isolated for maintenance. */
    @Transactional
    public int cancelUpcomingForEquipment(Long equipmentId, String reason) {
        List<Reservation> upcoming = reservations.findByEquipmentIdAndStatus(equipmentId, CONFIRMED);
        for (Reservation r : upcoming) {
            r.setStatus(CANCELLED);
            r.setCancelledAt(Instant.now());
            r.getStudent().releaseFrozen(r.getHours());
            if (!r.getEquipment().isComputing()) r.getEquipment().lock();
            events.publishEvent(new ReservationEvent(ReservationEvent.Type.CANCELLED_BY_ADMIN, r.getStudent(), r, reason));
        }
        return upcoming.size();
    }

    // ------------------------------------------------------------------ helpers

    private Student lockStudent(Long id) {
        return students.findByIdForUpdate(id).orElseThrow(() -> new NotFoundException("Student not found"));
    }

    private Reservation owned(Long studentId, Long id) {
        return reservations.findById(id)
                .filter(r -> r.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new NotFoundException("Reservation not found"));
    }

    private void requirePhysical(Equipment e) {
        if (e.isComputing()) throw new BusinessException("Computing resources have no locker.");
    }
}
