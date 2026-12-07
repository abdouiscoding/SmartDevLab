package com.smartdevlab.security;

import com.smartdevlab.domain.user.Role;

/** What the JWT filter puts in the security context. Controllers receive it with @AuthenticationPrincipal. */
public record UserPrincipal(Long id, String email, Role role) {}
