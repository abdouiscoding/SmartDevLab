package com.smartdevlab.domain.reservation;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.SoftwareImage;
import com.smartdevlab.domain.user.Student;
import jakarta.persistence.*;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** CLASS DIAGRAM: Reservation (startTime, endTime, status, qrCode, create(), registerReturn()). */
@Entity
@Table(name = "reservations")
@Getter
@Setter
@NoArgsConstructor
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Student student;

    @ManyToOne(optional = false)
    private Equipment equipment;

    /** Only for computing reservations. */
    @ManyToOne
    private SoftwareImage image;

    @Column(nullable = false)
    private Instant startTime;

    @Column(nullable = false)
    private Instant endTime;

    /** Hours frozen on the student's quota. */
    @Column(nullable = false)
    private double hours;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReservationStatus status = ReservationStatus.CONFIRMED;

    private String purpose;

    /** Secret shown as a QR code on the student's phone (physical equipment only). */
    private String qrCode;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant pickedUpAt;
    private Instant returnedAt;
    private Instant cancelledAt;

    /** create() from the class diagram. */
    public static Reservation create(Student student, Equipment equipment, SoftwareImage image,
                                     Instant start, double hours, String purpose) {
        Reservation r = new Reservation();
        r.student = student;
        r.equipment = equipment;
        r.image = image;
        r.startTime = start;
        r.hours = hours;
        r.endTime = start.plusSeconds(Math.round(hours * 3600));
        r.purpose = purpose == null ? "" : purpose.trim();
        r.status = ReservationStatus.CONFIRMED;
        r.qrCode = equipment.isComputing() ? null : UUID.randomUUID().toString();
        return r;
    }

    public boolean matchesQrCode(String scanned) {
        return qrCode != null && qrCode.equals(scanned);
    }

    /** registerReturn() from the class diagram: the loan ends. */
    public void registerReturn(Instant now) {
        if (status != ReservationStatus.ACTIVE && status != ReservationStatus.OVERDUE) {
            throw new BusinessException("This equipment is not currently on loan.");
        }
        returnedAt = now;
        status = ReservationStatus.COMPLETED;
    }

    /** Hours really used between {@code from} and {@code now}, never more than the frozen hours. */
    public double usedHours(Instant from, Instant now) {
        double h = Duration.between(from, now).toSeconds() / 3600.0;
        return Math.round(Math.min(hours, Math.max(0, h)) * 100) / 100.0;
    }
}
