package com.smartdevlab.strategy;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.domain.equipment.EquipmentStatus;
import java.time.Duration;
import java.time.Instant;

/** Rules shared by every strategy (template method): the subclass adds the rules of its own resource kind. */
abstract class AbstractReservationStrategy implements ReservationStrategy {

    @Override
    public final void validateReservation(ReservationDraft draft, Instant now) {
        if (draft.student().isBlocked()) {
            throw new BusinessException("Your account is blocked from new reservations until overdue equipment is returned.");
        }
        if (draft.equipment().getStatus() == EquipmentStatus.MAINTENANCE) {
            throw new BusinessException(draft.equipment().getName() + " is under maintenance and cannot be reserved.");
        }
        if (draft.start().isBefore(now.minus(Duration.ofMinutes(1)))) {
            throw new BusinessException("The start time must be in the future.");
        }
        validateSpecific(draft);
    }

    protected abstract void validateSpecific(ReservationDraft draft);

    protected void requireDuration(double hours, double min, double max) {
        if (hours < min || hours > max) {
            throw new BusinessException(String.format("Duration must be between %.1f and %.0f hours.", min, max));
        }
    }

    protected void requireWithinDays(Instant start, Instant now, int days) {
        if (start.isAfter(now.plus(Duration.ofDays(days)))) {
            throw new BusinessException("You can book at most " + days + " days ahead.");
        }
    }
}
