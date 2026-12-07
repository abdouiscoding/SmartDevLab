package com.smartdevlab.observer;

import com.smartdevlab.domain.notification.NotificationLevel;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.event.SessionEvent;
import com.smartdevlab.repository.ITAgentRepository;
import com.smartdevlab.repository.TechAdminRepository;
import com.smartdevlab.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Tells every IT agent and administrator when a session starts or has to be interrupted. */
@Component
@RequiredArgsConstructor
public class AgentNotification implements SessionObserver {

    private final NotificationService notifications;
    private final ITAgentRepository agents;
    private final TechAdminRepository admins;

    @Override
    public void update(SessionEvent event) {
        Session s = event.session();
        String node = s.getReservation().getEquipment().getName();
        String student = s.getReservation().getStudent().getFullName();

        switch (event.type()) {
            case DEPLOYED -> notifyStaff(NotificationLevel.INFO, "Session started on " + node,
                    student + " is now running on " + node + ".");
            case INTERRUPTED -> notifyStaff(NotificationLevel.WARNING, "Session interrupted on " + node,
                    student + "'s session was stopped and the node released. Reason: " + event.detail());
            case COMPLETED -> { /* nothing to report to staff */ }
        }
    }

    private void notifyStaff(NotificationLevel level, String title, String message) {
        agents.findAll().forEach(a -> notifications.send(a, level, title, message));
        admins.findAll().forEach(a -> notifications.send(a, level, title, message));
    }
}
