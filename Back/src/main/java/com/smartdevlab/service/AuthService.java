package com.smartdevlab.service;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.common.NotFoundException;
import com.smartdevlab.config.AppProperties;
import com.smartdevlab.domain.user.Student;
import com.smartdevlab.domain.user.User;
import com.smartdevlab.repository.StudentRepository;
import com.smartdevlab.repository.UserRepository;
import com.smartdevlab.security.JwtService;
import com.smartdevlab.web.dto.Dtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository users;
    private final StudentRepository students;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AppProperties props;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmailIgnoreCase(req.email().trim())
                .filter(u -> u.login(req.password(), encoder)) // User.login() from the class diagram
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));
        return new AuthResponse(jwt.generate(user), UserDto.from(user));
    }

    /** Public sign-up always creates a Student. Staff accounts are created by an administrator. */
    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) throw new BusinessException("An account with this email already exists.");
        if (students.existsByStudentNumber(req.studentId().trim())) throw new BusinessException("This student ID is already registered.");

        Student s = new Student();
        s.setEmail(email);
        s.setPassword(encoder.encode(req.password()));
        s.setFullName(req.name().trim());
        s.setStudentNumber(req.studentId().trim());
        s.setDepartment(req.department() == null ? null : req.department().trim());
        s.setHourQuota(props.quota().defaultHours());
        students.save(s);
        return new AuthResponse(jwt.generate(s), UserDto.from(s));
    }

    @Transactional(readOnly = true)
    public UserDto me(Long userId) {
        return UserDto.from(find(userId));
    }

    @Transactional
    public UserDto updateProfile(Long userId, UpdateProfileRequest req) {
        User u = find(userId);
        String email = req.email().trim().toLowerCase();
        if (!email.equalsIgnoreCase(u.getEmail()) && users.existsByEmailIgnoreCase(email)) {
            throw new BusinessException("Another account already uses this email.");
        }
        u.setFullName(req.name().trim());
        u.setEmail(email);
        u.setDepartment(req.department() == null ? null : req.department().trim());
        return UserDto.from(u);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User u = find(userId);
        if (!u.login(req.currentPassword(), encoder)) throw new BusinessException("Your current password is incorrect.");
        u.setPassword(encoder.encode(req.newPassword()));
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
    }
}
