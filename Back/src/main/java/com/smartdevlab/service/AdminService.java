package com.smartdevlab.service;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.common.NotFoundException;
import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.EquipmentStatus;
import com.smartdevlab.domain.notification.NotificationLevel;
import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.reservation.ReservationStatus;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import com.smartdevlab.domain.user.ITAgent;
import com.smartdevlab.domain.user.Role;
import com.smartdevlab.domain.user.Student;
import com.smartdevlab.domain.user.TechAdmin;
import com.smartdevlab.domain.user.User;
import com.smartdevlab.event.QuotaEvent;
import com.smartdevlab.repository.*;
import com.smartdevlab.web.dto.Dtos.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CLASS DIAGRAM: TechAdmin.viewHealthStatus() = overview() + health(),
 * TechAdmin.reallocateHours() = reallocateHours(). manageCatalog() is in CatalogService.
 * Also isolates faulty equipment and manages accounts.
 */
@Service
@RequiredArgsConstructor
public class AdminService {

    private final StudentRepository students;
    private final UserRepository users;
    private final ITAgentRepository agents;
    private final TechAdminRepository admins;
    private final EquipmentRepository equipment;
    private final ReservationRepository reservations;
    private final SessionRepository sessions;
    private final SessionService sessionService;
    private final ReservationService reservationService;
    private final NotificationService notifications;
    private final ApplicationEventPublisher events;
    private final PasswordEncoder encoder;

    // ------------------------------------------------------------------ supervision

    @Transactional(readOnly = true)
    public OverviewDto overview() {
        List<Equipment> all = equipment.findAll();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (ReservationStatus s : ReservationStatus.values()) byStatus.put(s.name(), reservations.countByStatus(s));

        long activeLoans = reservations.findByStatusOrderByStartTimeDesc(ReservationStatus.ACTIVE).stream()
                .filter(r -> !r.getEquipment().isComputing()).count();

        return new OverviewDto(
                students.count(),
                sessions.countByStatus(SessionStatus.RUNNING),
                activeLoans,
                reservations.countByStatus(ReservationStatus.OVERDUE),
                students.findAll().stream().filter(Student::isBlocked).count(),
                reservations.countByStatus(ReservationStatus.CONFIRMED),
                all.stream().filter(e -> e.getStatus() == EquipmentStatus.AVAILABLE).count(),
                all.stream().filter(e -> e.getStatus() == EquipmentStatus.IN_USE).count(),
                all.stream().filter(e -> e.getStatus() == EquipmentStatus.MAINTENANCE).count(),
                byStatus);
    }

    /** viewHealthStatus(): every machine with its state, load, temperature and who is using it. */
    @Transactional(readOnly = true)
    public List<EquipmentHealthDto> health() {
        List<EquipmentHealthDto> result = new ArrayList<>();
        for (Equipment e : equipment.findAllByOrderByNameAsc()) {
            Session running = sessions.findFirstByReservationEquipmentIdAndStatus(e.getId(), SessionStatus.RUNNING).orElse(null);
            Reservation loan = null;
            boolean overdue = false;
            if (!e.isComputing()) {
                loan = reservations.findByEquipmentIdAndStatus(e.getId(), ReservationStatus.OVERDUE).stream().findFirst().orElse(null);
                overdue = loan != null;
                if (loan == null) loan = reservations.findByEquipmentIdAndStatus(e.getId(), ReservationStatus.ACTIVE).stream().findFirst().orElse(null);
            }
            String heldBy = running != null ? running.getReservation().getStudent().getFullName()
                    : loan != null ? loan.getStudent().getFullName() : null;
            long upcoming = reservations.findByEquipmentIdAndStatus(e.getId(), ReservationStatus.CONFIRMED).size();
            result.add(new EquipmentHealthDto(EquipmentDto.from(e), running == null ? null : running.getId(), heldBy, upcoming, overdue));
        }
        return result;
    }

    /** Isolates a faulty machine: stops the running session, cancels future bookings, blocks new ones. */
    @Transactional
    public EquipmentDto isolate(Long equipmentId, String reason) {
        Equipment e = equipment.findByIdForUpdate(equipmentId).orElseThrow(() -> new NotFoundException("Equipment not found"));
        if (e.getStatus() == EquipmentStatus.MAINTENANCE) throw new BusinessException(e.getName() + " is already in maintenance.");
        String why = reason == null || reason.isBlank() ? "maintenance" : reason.trim();

        sessionService.interruptOnEquipment(equipmentId, "Node isolated for maintenance: " + why);
        reservationService.cancelUpcomingForEquipment(equipmentId, "the equipment was isolated for maintenance (" + why + ")");
        e.setStatus(EquipmentStatus.MAINTENANCE);
        e.setCurrentLoad(null);
        e.setTemperatureC(null);
        return EquipmentDto.from(e);
    }

    @Transactional
    public EquipmentDto restore(Long equipmentId) {
        Equipment e = equipment.findByIdForUpdate(equipmentId).orElseThrow(() -> new NotFoundException("Equipment not found"));
        if (e.getStatus() != EquipmentStatus.MAINTENANCE) throw new BusinessException(e.getName() + " is not in maintenance.");
        boolean stillOut = reservations.existsByEquipmentIdAndStatusIn(equipmentId,
                List.of(ReservationStatus.ACTIVE, ReservationStatus.OVERDUE));
        e.setStatus(stillOut ? EquipmentStatus.IN_USE : EquipmentStatus.AVAILABLE);
        return EquipmentDto.from(e);
    }

    // ------------------------------------------------------------------ people and quota

    @Transactional(readOnly = true)
    public List<UserDto> students() {
        return students.findAll().stream().map(UserDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<UserDto> staff() {
        List<UserDto> list = new ArrayList<>();
        admins.findAll().forEach(a -> list.add(UserDto.from(a)));
        agents.findAll().forEach(a -> list.add(UserDto.from(a)));
        return list;
    }

    /** reallocateHours(): adds (or removes) quota hours, for example for final-year project students. */
    @Transactional
    public UserDto reallocateHours(Long studentId, double hours, String reason) {
        if (hours == 0) throw new BusinessException("Enter a number of hours different from zero.");
        Student s = students.findByIdForUpdate(studentId).orElseThrow(() -> new NotFoundException("Student not found"));
        double updated = s.getHourQuota() + hours;
        if (updated < s.getFrozenHours()) {
            throw new BusinessException("Cannot remove hours that are frozen by the student's reservations.");
        }
        s.setHourQuota(updated);
        events.publishEvent(new QuotaEvent(s, hours, reason.trim()));
        return UserDto.from(s);
    }

    @Transactional
    public UserDto unblock(Long studentId) {
        Student s = students.findByIdForUpdate(studentId).orElseThrow(() -> new NotFoundException("Student not found"));
        s.unblock();
        notifications.send(s, NotificationLevel.INFO, "Account unblocked", "You can make new reservations again.");
        return UserDto.from(s);
    }

    @Transactional
    public UserDto createStaff(StaffRequest req) {
        if (req.role() == Role.STUDENT) throw new BusinessException("Students sign up on their own.");
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) throw new BusinessException("An account with this email already exists.");

        User u = req.role() == Role.TECH_ADMIN ? new TechAdmin() : new ITAgent();
        u.setEmail(email);
        u.setPassword(encoder.encode(req.password()));
        u.setFullName(req.name().trim());
        u.setDepartment(req.department());
        return UserDto.from(users.save(u));
    }
}
