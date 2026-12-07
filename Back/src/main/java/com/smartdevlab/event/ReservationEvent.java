package com.smartdevlab.event;

import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.user.Student;

/** Published by ReservationService, turned into notifications by ReservationEventListener. */
public record ReservationEvent(Type type, Student student, Reservation reservation, String detail) {

    public enum Type {
        CREATED, CANCELLED, CANCELLED_BY_ADMIN, LOCKER_OPENED, LOAN_STARTED, RETURNED, OVERDUE, EXPIRED
    }
}
