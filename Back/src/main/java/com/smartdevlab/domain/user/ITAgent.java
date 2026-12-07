package com.smartdevlab.domain.user;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.NoArgsConstructor;

/**
 * CLASS DIAGRAM: ITAgent (checkSession()).
 * checkSession() is SessionService.checkSession(), exposed by web/SessionController.
 */
@Entity
@Table(name = "it_agents")
@NoArgsConstructor
public class ITAgent extends User {
    @Override
    public Role getRole() {
        return Role.IT_AGENT;
    }
}
