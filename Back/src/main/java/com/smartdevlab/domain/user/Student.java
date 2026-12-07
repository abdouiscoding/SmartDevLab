package com.smartdevlab.domain.user;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.domain.reservation.Reservation;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * CLASS DIAGRAM: Student (hourQuota, frozenHours, blocked, reserve(), scanQRCode(), validateReturn(), applyPenalty()).
 *
 * hourQuota    = hours the student still owns
 * frozenHours  = part of hourQuota held by confirmed reservations
 * available    = hourQuota - frozenHours
 */
@Entity
@Table(name = "students")
@Getter
@Setter
@NoArgsConstructor
public class Student extends User {

    @Column(unique = true)
    private String studentNumber;

    private double hourQuota;
    private double frozenHours;
    private boolean blocked;

    @Override
    public Role getRole() {
        return Role.STUDENT;
    }

    public double availableHours() {
        return hourQuota - frozenHours;
    }

    /** reserve(): freezes the hours of a new reservation. Blocked students and empty quotas are refused. */
    public void reserve(double hours) {
        if (blocked) {
            throw new BusinessException("Your account is blocked from new reservations until overdue equipment is returned.");
        }
        if (hours > availableHours() + 1e-9) {
            throw new BusinessException(String.format(
                    "Not enough quota: you need %.1f h but only %.1f h are available.", hours, availableHours()));
        }
        frozenHours += hours;
    }

    /** Gives back hours that were frozen but never used (cancelled, expired). */
    public void releaseFrozen(double hours) {
        frozenHours = Math.max(0, frozenHours - hours);
    }

    /** Unfreezes the reserved hours and removes the ones that were really used from the quota. */
    public void consume(double reservedHours, double usedHours) {
        frozenHours = Math.max(0, frozenHours - reservedHours);
        hourQuota = Math.max(0, hourQuota - usedHours);
    }

    /** scanQRCode(): true when the scanned code is the one of this reservation. */
    public boolean scanQRCode(Reservation reservation, String scannedCode) {
        return reservation.matchesQrCode(scannedCode);
    }

    /** validateReturn(): the student confirms on the locker screen that the equipment is back. */
    public void validateReturn(Reservation reservation, Instant now) {
        reservation.registerReturn(now);
    }

    /** applyPenalty(): removes hours from the quota and blocks new reservations. */
    public void applyPenalty(double penaltyHours) {
        hourQuota = Math.max(0, hourQuota - penaltyHours);
        blocked = true;
    }

    public void unblock() {
        blocked = false;
    }
}
