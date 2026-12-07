package com.smartdevlab.observer;

import com.smartdevlab.event.SessionEvent;

/**
 * OBSERVER PATTERN (class diagram: SessionObserver, AgentNotification, StudentNotification).
 * Every Spring bean implementing this interface is told about each session event by SessionNotifier.
 */
public interface SessionObserver {
    void update(SessionEvent event);
}
