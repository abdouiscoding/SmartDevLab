package com.smartdevlab.web;

import com.smartdevlab.security.UserPrincipal;
import com.smartdevlab.service.AuthService;
import com.smartdevlab.web.dto.Dtos.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService auth;

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return auth.login(req);
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return auth.register(req);
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal UserPrincipal me) {
        return auth.me(me.id());
    }

    @PutMapping("/me")
    public UserDto updateProfile(@AuthenticationPrincipal UserPrincipal me, @Valid @RequestBody UpdateProfileRequest req) {
        return auth.updateProfile(me.id(), req);
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal UserPrincipal me, @Valid @RequestBody ChangePasswordRequest req) {
        auth.changePassword(me.id(), req);
        return ResponseEntity.noContent().build();
    }
}
