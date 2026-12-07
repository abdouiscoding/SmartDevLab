package com.smartdevlab.observer;

import com.smartdevlab.domain.notification.NotificationLevel;
import com.smartdevlab.domain.reservation.Reservation;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.event.SessionEvent;
import com.smartdevlab.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Tells the student: environment ready (with access credentials), session finished, or session interrupted (with the error log). */
@Component
@RequiredArgsConstructor
public class StudentNotification implements SessionObserver {

    private final NotificationService notifications;

    @Override
    public void update(SessionEvent event) {
        Session s = event.session();
        Reservation r = s.getReservation();
        String node = r.getEquipment().getName();

        switch (event.type()) {
            case DEPLOYED -> notifications.send(r.getStudent(), NotificationLevel.INFO, "Your environment on " + node + " is ready",
                    "Connect with: ssh " + s.getAccessUser() + "@" + s.getAccessHost() + "  (password: " + s.getAccessSecret()
                            + "). Image: " + (r.getImage() == null ? "none" : r.getImage().getName()) + ".");
            case COMPLETED -> notifications.send(r.getStudent(), NotificationLevel.INFO, "Session on " + node + " completed",
                    "The node was released. " + event.detail());
            case INTERRUPTED -> notifications.send(r.getStudent(), NotificationLevel.ERROR, "Session on " + node + " was interrupted",
                    s.getErrorLog());
        }
    }
}
