package com.smartdevlab.web;

import com.smartdevlab.security.UserPrincipal;
import com.smartdevlab.service.ReservationService;
import com.smartdevlab.web.dto.Dtos.ReservationDto;
import com.smartdevlab.web.dto.Dtos.ReservationRequest;
import com.smartdevlab.web.dto.Dtos.ScanRequest;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** CLASS DIAGRAM: ReservationController. STUDENT only (see SecurityConfig). */
@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService service;

    @GetMapping("/mine")
    public List<ReservationDto> mine(@AuthenticationPrincipal UserPrincipal me) {
        return service.mine(me.id());
    }

    @PostMapping
    public ReservationDto create(@AuthenticationPrincipal UserPrincipal me, @Valid @RequestBody ReservationRequest req) {
        return service.create(me.id(), req);
    }

    @PostMapping("/{id}/cancel")
    public ReservationDto cancel(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        return service.cancel(me.id(), id);
    }

    @PostMapping("/{id}/scan")
    public ReservationDto scan(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id, @Valid @RequestBody ScanRequest req) {
        return service.scan(me.id(), id, req.qrCode());
    }

    @PostMapping("/{id}/pickup")
    public ReservationDto pickup(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        return service.pickup(me.id(), id);
    }

    @PostMapping("/{id}/return")
    public ReservationDto returnEquipment(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        return service.returnEquipment(me.id(), id);
    }
}
