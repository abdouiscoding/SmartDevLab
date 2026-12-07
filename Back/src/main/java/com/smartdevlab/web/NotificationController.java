package com.smartdevlab.web;

import com.smartdevlab.security.UserPrincipal;
import com.smartdevlab.service.NotificationService;
import com.smartdevlab.web.dto.Dtos.NotificationDto;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;

    @GetMapping
    public List<NotificationDto> mine(@AuthenticationPrincipal UserPrincipal me) {
        return service.mine(me.id());
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> read(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id) {
        service.markSeen(me.id(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> readAll(@AuthenticationPrincipal UserPrincipal me) {
        service.markAllSeen(me.id());
        return ResponseEntity.noContent().build();
    }
}
