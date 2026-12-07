package com.smartdevlab.domain.session.state;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import java.time.Instant;

public final class InterruptedState implements SessionState {

    static final InterruptedState INSTANCE = new InterruptedState();

    private InterruptedState() {}

    @Override
    public SessionStatus status() {
        return SessionStatus.INTERRUPTED;
    }

    @Override
    public SessionState interrupt(Session session, String log, Instant now) {
        throw new BusinessException("This session was already interrupted.");
    }

    @Override
    public SessionState complete(Session session, Instant now) {
        throw new BusinessException("This session was interrupted and cannot be completed.");
    }
}
