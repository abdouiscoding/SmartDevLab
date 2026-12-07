package com.smartdevlab.domain.reservation;

public enum ReservationStatus {
    CONFIRMED,    // booked, hours frozen, waiting for the slot (or the pick-up)
    ACTIVE,       // session running, or equipment on loan
    COMPLETED,
    CANCELLED,
    INTERRUPTED,  // computing session stopped by monitoring
    OVERDUE,      // loan not returned by the scheduled time
    EXPIRED       // slot passed without being used
}
