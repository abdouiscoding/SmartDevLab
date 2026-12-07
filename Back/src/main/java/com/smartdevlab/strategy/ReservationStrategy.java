package com.smartdevlab.strategy;

import com.smartdevlab.domain.equipment.Equipment;
import java.time.Instant;

/**
 * STRATEGY PATTERN (class diagram: ReservationStrategy, EquipmentReservationStrategy, ComputingReservationStrategy).
 * Each kind of resource has its own booking rules. ReservationService picks the strategy
 * that supports the requested equipment, so adding a new kind of resource means adding one class.
 */
public interface ReservationStrategy {

    boolean supports(Equipment equipment);

    /** Throws BusinessException when the request breaks a rule of this kind of resource. */
    void validateReservation(ReservationDraft draft, Instant now);
}
