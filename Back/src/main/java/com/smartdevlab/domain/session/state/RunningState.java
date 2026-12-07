package com.smartdevlab.domain.session.state;

import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import java.time.Instant;

public final class RunningState implements SessionState {

    static final RunningState INSTANCE = new RunningState();

    private RunningState() {}

    @Override
    public SessionStatus status() {
        return SessionStatus.RUNNING;
    }

    @Override
    public SessionState interrupt(Session session, String log, Instant now) {
        session.setErrorLog(log);
        session.setEndedAt(now);
        return InterruptedState.INSTANCE;
    }

    @Override
    public SessionState complete(Session session, Instant now) {
        session.setEndedAt(now);
        return CompletedState.INSTANCE;
    }
}
