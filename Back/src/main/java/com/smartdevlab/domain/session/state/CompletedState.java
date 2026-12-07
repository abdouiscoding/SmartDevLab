package com.smartdevlab.domain.session.state;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import java.time.Instant;

public final class CompletedState implements SessionState {

    static final CompletedState INSTANCE = new CompletedState();

    private CompletedState() {}

    @Override
    public SessionStatus status() {
        return SessionStatus.COMPLETED;
    }

    @Override
    public SessionState interrupt(Session session, String log, Instant now) {
        throw new BusinessException("This session has already completed.");
    }

    @Override
    public SessionState complete(Session session, Instant now) {
        throw new BusinessException("This session has already completed.");
    }
}
