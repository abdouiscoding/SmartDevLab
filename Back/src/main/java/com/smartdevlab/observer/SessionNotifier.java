package com.smartdevlab.observer;

import com.smartdevlab.event.SessionEvent;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * The subject side of the Observer pattern ("Session notifies SessionObserver").
 * SessionService publishes a SessionEvent, this class receives it as a Spring event
 * and forwards it to every registered observer.
 */
@Component
@RequiredArgsConstructor
public class SessionNotifier {

    private final List<SessionObserver> observers;

    @EventListener
    public void on(SessionEvent event) {
        observers.forEach(observer -> observer.update(event));
    }
}
