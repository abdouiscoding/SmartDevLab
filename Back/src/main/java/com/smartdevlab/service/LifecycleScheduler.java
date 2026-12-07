package com.smartdevlab.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * The automatic parts of the specification, checked every 30 seconds:
 *  1. deploy the environment when a computing slot starts
 *  2. end sessions whose slot is over and release the node
 *  3. expire reservations that were never used
 *  4. block students and apply the penalty when equipment is not returned on time
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LifecycleScheduler {

    private final SessionService sessions;
    private final ReservationService reservations;

    @Scheduled(fixedDelayString = "${smartdevlab.scheduler.delay-ms:30000}")
    public void tick() {
        run("deploy", sessions::deployDueSessions);
        run("close sessions", sessions::closeFinishedSessions);
        run("expire reservations", reservations::expireMissed);
        run("flag overdue loans", reservations::flagOverdueLoans);
    }

    private void run(String step, java.util.function.IntSupplier action) {
        try {
            int n = action.getAsInt();
            if (n > 0) log.info("scheduler: {} -> {}", step, n);
        } catch (RuntimeException e) {
            log.error("scheduler step '{}' failed", step, e);
        }
    }
}
