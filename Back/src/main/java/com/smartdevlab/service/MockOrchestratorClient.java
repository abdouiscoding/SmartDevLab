package com.smartdevlab.service;

import com.smartdevlab.domain.reservation.Reservation;
import java.security.SecureRandom;
import java.util.Base64;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/** Pretends to talk to an orchestrator: logs the calls and generates random credentials. */
@Slf4j
@Component
public class MockOrchestratorClient implements OrchestratorClient {

    private final SecureRandom random = new SecureRandom();

    @Override
    public AccessInfo deploy(Reservation r) {
        byte[] bytes = new byte[9];
        random.nextBytes(bytes);
        String secret = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String host = r.getEquipment().getName().toLowerCase().replace(' ', '-') + ".lab.university.edu";
        String user = "student" + r.getStudent().getId();
        log.info("[orchestrator] deploying image {} on {} for {}",
                r.getImage() == null ? "-" : r.getImage().getTag(), r.getEquipment().getName(), user);
        return new AccessInfo(host, user, secret);
    }

    @Override
    public void release(Reservation r) {
        log.info("[orchestrator] released {}", r.getEquipment().getName());
    }
}
