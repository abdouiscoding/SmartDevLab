package com.smartdevlab.event;

import com.smartdevlab.domain.notification.NotificationLevel;
import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.service.NotificationService;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * EVENTS FOR NOTIFICATIONS (reservation side): listens to ReservationEvent and QuotaEvent
 * and stores a notification for the student. Session events go through the Observer pattern instead.
 * Listeners run in the publisher's transaction; switch to @TransactionalEventListener(AFTER_COMMIT)
 * plus @Async if you later send emails or push messages from here.
 */
@Component
@RequiredArgsConstructor
public class ReservationEventListener {

    private static final DateTimeFormatter WHEN =
            DateTimeFormatter.ofPattern("EEE d MMM, HH:mm 'UTC'").withZone(ZoneOffset.UTC);

    private final NotificationService notifications;

    @EventListener
    public void on(ReservationEvent event) {
        Reservation r = event.reservation();
        String item = r.getEquipment().getName();
        var student = event.student();

        switch (event.type()) {
            case CREATED -> notifications.send(student, NotificationLevel.INFO, "Reservation confirmed",
                    item + " is booked from " + WHEN.format(r.getStartTime()) + " to " + WHEN.format(r.getEndTime())
                            + ". " + hours(r.getHours()) + " were frozen on your quota.");
            case CANCELLED -> notifications.send(student, NotificationLevel.INFO, "Reservation cancelled",
                    "Your booking of " + item + " was cancelled. " + hours(r.getHours()) + " were given back.");
            case CANCELLED_BY_ADMIN -> notifications.send(student, NotificationLevel.WARNING, "Reservation cancelled by the lab",
                    "Your booking of " + item + " was cancelled: " + event.detail() + ". " + hours(r.getHours()) + " were given back.");
            case LOCKER_OPENED -> notifications.send(student, NotificationLevel.INFO, "Locker " + r.getEquipment().getLockerId() + " unlocked",
                    "Take " + item + " and close the door. The loan starts when the locker is closed.");
            case LOAN_STARTED -> notifications.send(student, NotificationLevel.INFO, "Loan started",
                    "Return " + item + " to its locker before " + WHEN.format(r.getEndTime()) + ".");
            case RETURNED -> notifications.send(student, NotificationLevel.INFO, "Return validated",
                    item + " is back in its locker. " + event.detail());
            case OVERDUE -> notifications.send(student, NotificationLevel.ERROR, "Equipment not returned",
                    item + " was due at " + WHEN.format(r.getEndTime()) + ". " + event.detail());
            case EXPIRED -> notifications.send(student, NotificationLevel.WARNING, "Reservation expired",
                    "You did not use " + item + " during your slot. " + hours(r.getHours()) + " were given back.");
        }
    }

    @EventListener
    public void on(QuotaEvent event) {
        boolean added = event.deltaHours() > 0;
        notifications.send(event.student(), added ? NotificationLevel.INFO : NotificationLevel.WARNING,
                added ? "Quota hours added" : "Quota hours removed",
                String.format("%+.1f h: %s", event.deltaHours(), event.reason()));
    }

    private static String hours(double h) {
        return String.format("%.1f h", h);
    }
}
