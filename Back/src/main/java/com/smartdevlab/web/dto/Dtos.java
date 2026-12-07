package com.smartdevlab.web.dto;

import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.EquipmentType;
import com.smartdevlab.domain.equipment.SoftwareImage;
import com.smartdevlab.domain.notification.Notification;
import com.smartdevlab.domain.notification.NotificationLevel;
import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.reservation.ReservationStatus;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import com.smartdevlab.domain.user.Role;
import com.smartdevlab.domain.user.Student;
import com.smartdevlab.domain.user.User;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.Map;

/** Request and response bodies of the REST API. Entities never leave the service layer. */
public final class Dtos {

    private Dtos() {}

    // ------------------------------------------------------------------ requests

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}

    public record RegisterRequest(@NotBlank String name, @NotBlank String studentId, @NotBlank @Email String email,
                                  @NotBlank @Size(min = 8, message = "Use a password with at least 8 characters.") String password,
                                  String department) {}

    public record UpdateProfileRequest(@NotBlank String name, @NotBlank @Email String email, String department) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                        @NotBlank @Size(min = 8, message = "Use a password with at least 8 characters.") String newPassword) {}

    public record ReservationRequest(@NotNull Long equipmentId, Long imageId, @NotNull Instant startTime,
                                     @Positive double hours, @Size(max = 160) String purpose) {}

    public record ScanRequest(@NotBlank String qrCode) {}

    public record MetricsRequest(@NotNull @DecimalMin("0") @DecimalMax("100") Double cpuLoad,
                                 @NotNull @DecimalMin("0") Double ramUsedGb,
                                 @DecimalMin("0") Double gpuMemUsedGb,
                                 @NotNull Double temperatureC,
                                 boolean crashed) {}

    public record InterruptRequest(String reason) {}

    public record IsolateRequest(String reason) {}

    public record HoursRequest(@NotNull Double hours, @NotBlank String reason) {}

    public record StaffRequest(@NotBlank String name, @NotBlank @Email String email,
                               @NotBlank @Size(min = 8, message = "Use a password with at least 8 characters.") String password,
                               @NotNull Role role, String department) {}

    public record EquipmentRequest(@NotBlank String name, @NotNull EquipmentType type, @Min(1) @Max(4) int tier,
                                   String location, Integer lockerId, String cpu, Integer cores, Integer ramGb,
                                   String gpu, Integer gpuMemGb, String storage, String description) {}

    public record ImageRequest(@NotBlank String name, @NotBlank String tag, String description,
                               EquipmentType targetType, boolean enabled) {}

    // ------------------------------------------------------------------ responses

    public record AuthResponse(String token, UserDto user) {}

    public record UserDto(Long id, String name, String email, Role role, String studentId, String department,
                          double hourQuota, double frozenHours, double availableHours, boolean blocked) {
        public static UserDto from(User u) {
            if (u instanceof Student s) {
                return new UserDto(s.getId(), s.getFullName(), s.getEmail(), s.getRole(), s.getStudentNumber(),
                        s.getDepartment(), s.getHourQuota(), s.getFrozenHours(), s.availableHours(), s.isBlocked());
            }
            return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), null, u.getDepartment(), 0, 0, 0, false);
        }
    }

    public record EquipmentDto(Long id, String name, EquipmentType type, boolean computing, String status, int tier,
                               String cpu, Integer cores, Integer ramGb, String gpu, Integer gpuMemGb, String storage,
                               String location, Integer lockerId, boolean lockerLocked, String description,
                               Integer currentLoad, Integer temperatureC) {
        public static EquipmentDto from(Equipment e) {
            return new EquipmentDto(e.getId(), e.getName(), e.getType(), e.isComputing(), e.getStatus().name(), e.getTier(),
                    e.getCpu(), e.getCores(), e.getRamGb(), e.getGpu(), e.getGpuMemGb(), e.getStorage(), e.getLocation(),
                    e.getLockerId(), e.isLockerLocked(), e.getDescription(), e.getCurrentLoad(), e.getTemperatureC());
        }
    }

    public record ImageDto(Long id, String name, String tag, String description, EquipmentType targetType, boolean enabled) {
        public static ImageDto from(SoftwareImage i) {
            return new ImageDto(i.getId(), i.getName(), i.getTag(), i.getDescription(), i.getTargetType(), i.isEnabled());
        }
    }

    public record BookingDto(Instant start, Instant end) {}

    public record ReservationDto(Long id, Long equipmentId, String equipmentName, EquipmentType equipmentType, boolean computing,
                                 Integer lockerId, boolean lockerOpen, Long studentId, String studentName,
                                 Long imageId, String imageName, Instant startTime, Instant endTime, double hours,
                                 ReservationStatus status, String purpose, String qrCode,
                                 Instant createdAt, Instant pickedUpAt, Instant returnedAt) {
        /** The QR code is a secret: only the owner of the reservation receives it, and only while it is useful. */
        public static ReservationDto from(Reservation r, boolean includeQr) {
            Equipment e = r.getEquipment();
            boolean qrUseful = r.getStatus() == ReservationStatus.CONFIRMED;
            return new ReservationDto(r.getId(), e.getId(), e.getName(), e.getType(), e.isComputing(),
                    e.getLockerId(), !e.isComputing() && !e.isLockerLocked(), r.getStudent().getId(), r.getStudent().getFullName(),
                    r.getImage() == null ? null : r.getImage().getId(), r.getImage() == null ? null : r.getImage().getName(),
                    r.getStartTime(), r.getEndTime(), r.getHours(), r.getStatus(), r.getPurpose(),
                    includeQr && qrUseful ? r.getQrCode() : null, r.getCreatedAt(), r.getPickedUpAt(), r.getReturnedAt());
        }
    }

    public record SessionDto(Long id, Long reservationId, Long equipmentId, String equipmentName, String studentName,
                             String imageName, SessionStatus status, String metrics, String errorLog,
                             Instant startedAt, Instant endedAt, Instant endsAt, Instant lastMetricsAt,
                             String accessHost, String accessUser, String accessSecret) {
        /** Access credentials are only sent to the student who owns the running session. */
        public static SessionDto from(Session s, boolean includeCredentials) {
            Reservation r = s.getReservation();
            boolean creds = includeCredentials && s.getStatus() == SessionStatus.RUNNING;
            return new SessionDto(s.getId(), r.getId(), r.getEquipment().getId(), r.getEquipment().getName(),
                    r.getStudent().getFullName(), r.getImage() == null ? null : r.getImage().getName(), s.getStatus(),
                    s.getMetrics(), s.getErrorLog(), s.getStartedAt(), s.getEndedAt(), r.getEndTime(), s.getLastMetricsAt(),
                    creds ? s.getAccessHost() : null, creds ? s.getAccessUser() : null, creds ? s.getAccessSecret() : null);
        }
    }

    public record NotificationDto(Long id, NotificationLevel level, String title, String message, boolean read, Instant createdAt) {
        public static NotificationDto from(Notification n) {
            return new NotificationDto(n.getId(), n.getLevel(), n.getTitle(), n.getMessage(), n.isSeen(), n.getCreatedAt());
        }
    }

    public record OverviewDto(long students, long runningSessions, long activeLoans, long overdueLoans, long blockedStudents,
                              long upcomingReservations, long equipmentAvailable, long equipmentInUse, long equipmentMaintenance,
                              Map<String, Long> reservationsByStatus) {}

    public record EquipmentHealthDto(EquipmentDto equipment, Long activeSessionId, String heldBy,
                                     long upcomingReservations, boolean overdue) {}
}
