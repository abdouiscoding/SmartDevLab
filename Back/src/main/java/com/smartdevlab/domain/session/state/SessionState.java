package com.smartdevlab.domain.session.state;

import com.smartdevlab.domain.session.Session;
import com.smartdevlab.domain.session.SessionStatus;
import java.time.Instant;

/**
 * STATE PATTERN (class diagram: SessionState, RunningState, CompletedState, InterruptedState).
 * The Session delegates every transition to its current state. A state either performs the
 * transition and returns the next state, or refuses it. Only a running session can end.
 */
public interface SessionState {

    SessionStatus status();

    /** Stops the session because of a problem. {@code log} is the generated error log. */
    SessionState interrupt(Session session, String log, Instant now);

    /** Ends the session normally. */
    SessionState complete(Session session, Instant now);

    static SessionState of(SessionStatus status) {
        return switch (status) {
            case RUNNING -> RunningState.INSTANCE;
            case COMPLETED -> CompletedState.INSTANCE;
            case INTERRUPTED -> InterruptedState.INSTANCE;
        };
    }
}
