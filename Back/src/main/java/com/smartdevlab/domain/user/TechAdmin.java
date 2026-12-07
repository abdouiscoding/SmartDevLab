package com.smartdevlab.domain.user;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.NoArgsConstructor;

/**
 * CLASS DIAGRAM: TechAdmin (viewHealthStatus(), reallocateHours(), manageCatalog()).
 * Those three behaviours are implemented in service/AdminService and service/CatalogService
 * and exposed by web/AdminController.
 */
@Entity
@Table(name = "tech_admins")
@NoArgsConstructor
public class TechAdmin extends User {
    @Override
    public Role getRole() {
        return Role.TECH_ADMIN;
    }
}
