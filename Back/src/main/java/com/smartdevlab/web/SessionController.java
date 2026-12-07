package com.smartdevlab.web;

import com.smartdevlab.security.UserPrincipal;
import com.smartdevlab.service.SessionService;
import com.smartdevlab.web.dto.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * CLASS DIAGRAM: SessionController.
 * Students: /mine and /{id}/finish. IT agents and administrators: everything else (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService service;

    @GetMapping("/mine")
    public List<SessionDto> mine(@AuthenticationPrincipal UserPrincipal me) {
        return service.mine(me.id());
    }

    @PostMapping("/{id}/finish")
    public SessionDto finish(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        return service.finish(me.id(), id);
    }

    @GetMapping
    public List<SessionDto> all() {
        return service.all();
    }

    /** ITAgent.checkSession() */
    @GetMapping("/{id}")
    public SessionDto check(@PathVariable Long id) {
        return service.checkSession(id);
    }

    /** checkMetrics(): called by the monitoring agent (or by an IT agent from the monitoring page). */
    @PostMapping("/{id}/metrics")
    public SessionDto metrics(@PathVariable Long id, @Valid @RequestBody MetricsRequest req) {
        return service.checkMetrics(id, req);
    }

    @PostMapping("/{id}/interrupt")
    public SessionDto interrupt(@PathVariable Long id, @RequestBody(required = false) InterruptRequest req) {
        return service.interruptSession(id, req == null ? null : req.reason());
    }

    @GetMapping("/{id}/log")
    public Map<String, String> log(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        return Map.of("log", service.generateLog(id, me));
    }
}
