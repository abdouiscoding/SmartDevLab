package com.smartdevlab.service;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.common.NotFoundException;
import com.smartdevlab.config.AppProperties;
import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.EquipmentStatus;
import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.reservation.ReservationStatus;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import com.smartdevlab.domain.user.Role;
import com.smartdevlab.event.SessionEvent;
import com.smartdevlab.repository.ReservationRepository;
import com.smartdevlab.repository.SessionRepository;
import com.smartdevlab.security.UserPrincipal;
import com.smartdevlab.service.OrchestratorClient.AccessInfo;
import com.smartdevlab.web.dto.Dtos.MetricsRequest;
import com.smartdevlab.web.dto.Dtos.SessionDto;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CLASS DIAGRAM: SessionController (checkMetrics(), interruptSession(), generateLog()) and ITAgent.checkSession().
 * web/SessionController is the HTTP entry point, this service holds the logic.
 * Every transition goes through the STATE PATTERN (Session.interrupt / Session.complete)
 * and ends by publishing a SessionEvent for the OBSERVER PATTERN.
 */
@Service
@RequiredArgsConstructor
public class SessionService {

    private final SessionRepository sessions;
    private final ReservationRepository reservations;
    private final OrchestratorClient orchestrator;
    private final ApplicationEventPublisher events;
    private final AppProperties props;

    // ------------------------------------------------------------------ deployment and end of slot

    /** At the scheduled time the environment is deployed automatically. */
    @Transactional
    public int deployDueSessions() {
        Instant now = Instant.now();
        List<Reservation> due = reservations.findByStatusAndStartTimeLessThanEqualAndEndTimeGreaterThan(
                ReservationStatus.CONFIRMED, now, now);
        int count = 0;
        for (Reservation r : due) {
            if (r.getEquipment().isComputing()) {
                deploy(r, now);
                count++;
            }
        }
        return count;
    }

    private void deploy(Reservation r, Instant now) {
        Equipment e = r.getEquipment();
        AccessInfo access = orchestrator.deploy(r); // container + SSH/web credentials

        Session s = new Session();
        s.setReservation(r);
        s.deploy(access.host(), access.user(), access.secret(), now);
        s.setMetrics("Waiting for the first report from the monitoring agent.");
        sessions.save(s);

        r.setStatus(ReservationStatus.ACTIVE);
        e.setStatus(EquipmentStatus.IN_USE);
        e.setCurrentLoad(0);
        events.publishEvent(new SessionEvent(SessionEvent.Type.DEPLOYED, s, null));
    }

    /** Sessions whose slot is over end normally and the node is released. */
    @Transactional
    public int closeFinishedSessions() {
        Instant now = Instant.now();
        List<Session> finished = sessions.findByStatusAndReservationEndTimeLessThanEqual(SessionStatus.RUNNING, now);
        finished.forEach(s -> complete(s, now));
        return finished.size();
    }

    /** The student ends the session before the end of the slot. */
    @Transactional
    public SessionDto finish(Long studentId, Long sessionId) {
        Session s = find(sessionId);
        if (!s.getReservation().getStudent().getId().equals(studentId)) throw new AccessDeniedException("Not your session");
        complete(s, Instant.now());
        return SessionDto.from(s, false);
    }

    private void complete(Session s, Instant now) {
        s.complete(now); // STATE: only a running session can complete
        Reservation r = s.getReservation();
        double used = r.usedHours(s.getStartedAt(), now);
        r.getStudent().consume(r.getHours(), used);
        r.setStatus(ReservationStatus.COMPLETED);
        release(r);
        events.publishEvent(new SessionEvent(SessionEvent.Type.COMPLETED, s, String.format("%.1f h were used.", used)));
    }

    // ------------------------------------------------------------------ monitoring

    /**
     * checkMetrics(): the monitoring agent reports CPU load, memory, GPU memory and temperature.
     * The session is interrupted when the application crashed, memory exceeds the allocation,
     * or the node stays too hot for longer than the grace period.
     */
    @Transactional
    public SessionDto checkMetrics(Long sessionId, MetricsRequest m) {
        Session s = find(sessionId);
        if (s.getStatus() != SessionStatus.RUNNING) throw new BusinessException("This session is not running.");
        Instant now = Instant.now();
        Equipment e = s.getReservation().getEquipment();

        s.setMetrics(describe(m));
        s.setLastMetricsAt(now);
        e.setCurrentLoad((int) Math.round(m.cpuLoad()));
        e.setTemperatureC((int) Math.round(m.temperatureC()));

        String violation = findViolation(m, e, s, now);
        if (violation != null) interrupt(s, violation, now);
        return SessionDto.from(s, false);
    }

    private String findViolation(MetricsRequest m, Equipment e, Session s, Instant now) {
        if (m.crashed()) return "The application crashed.";
        if (e.getRamGb() != null && m.ramUsedGb() > e.getRamGb()) {
            return String.format("Memory limit exceeded: %.1f GB used, %d GB allocated.", m.ramUsedGb(), e.getRamGb());
        }
        if (m.gpuMemUsedGb() != null && e.getGpuMemGb() != null && m.gpuMemUsedGb() > e.getGpuMemGb()) {
            return String.format("GPU memory limit exceeded: %.1f GB used, %d GB available.", m.gpuMemUsedGb(), e.getGpuMemGb());
        }
        if (m.temperatureC() > props.monitoring().overheatCelsius()) {
            if (s.getOverheatSince() == null) {
                s.setOverheatSince(now);
            } else if (Duration.between(s.getOverheatSince(), now)
                    .compareTo(Duration.ofMinutes(props.monitoring().overheatGraceMinutes())) > 0) {
                return String.format("The node overheated (%.0f °C) for more than %d minutes.",
                        m.temperatureC(), props.monitoring().overheatGraceMinutes());
            }
        } else {
            s.setOverheatSince(null);
        }
        return null;
    }

    /** interruptSession(): an IT agent stops a session by hand. */
    @Transactional
    public SessionDto interruptSession(Long sessionId, String reason) {
        Session s = find(sessionId);
        interrupt(s, reason == null || reason.isBlank() ? "Interrupted by the IT staff." : reason.trim(), Instant.now());
        return SessionDto.from(s, false);
    }

    /** Used by AdminService when a node is isolated while a session is running on it. */
    @Transactional
    public void interruptOnEquipment(Long equipmentId, String reason) {
        sessions.findFirstByReservationEquipmentIdAndStatus(equipmentId, SessionStatus.RUNNING)
                .ifPresent(s -> interrupt(s, reason, Instant.now()));
    }

    /** Clean interruption: error log, hours settled, node released, student and staff notified. */
    private void interrupt(Session s, String reason, Instant now) {
        String log = buildLog(s, reason, now);
        s.interrupt(log, now); // STATE: refuses unless the session is running
        Reservation r = s.getReservation();
        double used = r.usedHours(s.getStartedAt(), now);
        r.getStudent().consume(r.getHours(), used);
        r.setStatus(ReservationStatus.INTERRUPTED);
        release(r);
        events.publishEvent(new SessionEvent(SessionEvent.Type.INTERRUPTED, s, reason));
    }

    private void release(Reservation r) {
        Equipment e = r.getEquipment();
        if (e.getStatus() == EquipmentStatus.IN_USE) e.setStatus(EquipmentStatus.AVAILABLE);
        e.setCurrentLoad(null);
        e.setTemperatureC(null);
        orchestrator.release(r);
    }

    // ------------------------------------------------------------------ queries

    @Transactional(readOnly = true)
    public List<SessionDto> mine(Long studentId) {
        return sessions.findByReservationStudentIdOrderByStartedAtDesc(studentId).stream()
                .map(s -> SessionDto.from(s, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<SessionDto> all() {
        return sessions.findAllByOrderByStartedAtDesc().stream().map(s -> SessionDto.from(s, false)).toList();
    }

    /** ITAgent.checkSession() */
    @Transactional(readOnly = true)
    public SessionDto checkSession(Long sessionId) {
        return SessionDto.from(find(sessionId), false);
    }

    /** generateLog(): the stored error log of an interrupted session, or a fresh report for any other session. */
    @Transactional(readOnly = true)
    public String generateLog(Long sessionId, UserPrincipal me) {
        Session s = find(sessionId);
        boolean owner = s.getReservation().getStudent().getId().equals(me.id());
        if (me.role() == Role.STUDENT && !owner) throw new AccessDeniedException("Not your session");
        return s.getErrorLog() != null ? s.getErrorLog() : buildLog(s, "No incident, report requested on demand.", Instant.now());
    }

    // ------------------------------------------------------------------ helpers

    private String buildLog(Session s, String reason, Instant now) {
        Reservation r = s.getReservation();
        return String.join("\n",
                "SmartDevLab session log",
                "Generated: " + now,
                "Node: " + r.getEquipment().getName(),
                "Student: " + r.getStudent().getFullName(),
                "Image: " + (r.getImage() == null ? "-" : r.getImage().getTag()),
                "Started: " + s.getStartedAt(),
                "Reason: " + reason,
                "Last metrics: " + (s.getMetrics() == null ? "none received" : s.getMetrics()),
                "The environment was stopped cleanly and the node has been released.");
    }

    private String describe(MetricsRequest m) {
        return String.format("CPU %.0f%%, RAM %.1f GB, GPU memory %s, temperature %.0f °C",
                m.cpuLoad(), m.ramUsedGb(), m.gpuMemUsedGb() == null ? "n/a" : String.format("%.1f GB", m.gpuMemUsedGb()),
                m.temperatureC());
    }

    private Session find(Long id) {
        return sessions.findById(id).orElseThrow(() -> new NotFoundException("Session not found"));
    }
}
