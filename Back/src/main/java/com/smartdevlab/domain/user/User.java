package com.smartdevlab.domain.user;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * CLASS DIAGRAM: User (email, password, login()) and its three subclasses.
 * JOINED inheritance: one "users" table plus one table per subclass.
 */
@Entity
@Table(name = "users")
@Inheritance(strategy = InheritanceType.JOINED)
@Getter
@Setter
@NoArgsConstructor
public abstract class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    /** BCrypt hash, never the raw password. */
    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String fullName;

    private String department;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public abstract Role getRole();

    /** login() from the class diagram: true when the raw password matches the stored hash. */
    public boolean login(String rawPassword, PasswordEncoder encoder) {
        return encoder.matches(rawPassword, password);
    }
}
