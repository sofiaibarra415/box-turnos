package com.sofiaibarra.turnos.auth;

import java.time.Clock;
import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sofiaibarra.turnos.common.ApiException;
import com.sofiaibarra.turnos.user.Role;
import com.sofiaibarra.turnos.user.User;
import com.sofiaibarra.turnos.user.UserRepository;
import com.sofiaibarra.turnos.user.UserView;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final Clock clock;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokens, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.clock = clock;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("Ya existe una cuenta con ese email");
        }
        User user = users.save(new User(request.name().trim(), email,
                passwordEncoder.encode(request.password()), Role.MEMBER, clock.instant()));
        return new AuthResponse(tokens.issue(user), UserView.of(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmail(normalize(request.email()))
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> ApiException.unauthorized("Email o contraseña incorrectos"));
        return new AuthResponse(tokens.issue(user), UserView.of(user));
    }

    static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
