package com.smartdevlab.event;

import com.smartdevlab.domain.session.Session;

/** Published by SessionService whenever a session is deployed, completed or interrupted. */
public record SessionEvent(Type type, Session session, String detail) {

    public enum Type { DEPLOYED, COMPLETED, INTERRUPTED }
}
