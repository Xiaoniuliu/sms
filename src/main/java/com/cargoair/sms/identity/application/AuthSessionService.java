package com.cargoair.sms.identity.application;

import com.cargoair.sms.identity.domain.UserEntity;
import com.cargoair.sms.identity.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthSessionService {

    private static final String AUTHORIZATION_HEADER = "Authorization";
    private static final String USERNAME_HEADER = "X-Username";
    private static final String BEARER_PREFIX = "Bearer ";
    private static final String DEFAULT_PASSWORD = "Sms@123456";
    private static final Duration SESSION_TTL = Duration.ofHours(12);

    private final UserRepository userRepository;
    private final Map<String, SessionRecord> sessions = new ConcurrentHashMap<>();

    public AuthSessionService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Map<String, Object> login(String username, String password) {
        UserEntity user = userRepository.findByUsername(username.trim())
                .orElseThrow(() -> new AuthenticationRequiredException("Invalid username or password."));

        assertActive(user);
        if (!matchesPassword(user, password)) {
            throw new AuthenticationRequiredException("Invalid username or password.");
        }

        return createSession(user);
    }

    public Map<String, Object> createSession(UserEntity user) {
        assertActive(user);

        String token = UUID.randomUUID().toString().replace("-", "");
        Instant expiresAt = Instant.now().plus(SESSION_TTL);
        sessions.put(token, new SessionRecord(user.getUsername(), expiresAt));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("username", user.getUsername());
        body.put("displayName", user.getDisplayName());
        body.put("expiresAt", expiresAt.toString());
        return body;
    }

    public String resolveUsername(HttpServletRequest request) {
        if (request == null) {
            throw new AuthenticationRequiredException("Authentication is required.");
        }

        String authorization = request.getHeader(AUTHORIZATION_HEADER);
        if (authorization == null || !authorization.startsWith(BEARER_PREFIX)) {
            String legacyUsername = request.getHeader(USERNAME_HEADER);
            if (legacyUsername != null && !legacyUsername.isBlank()) {
                return legacyUsername.trim();
            }
            throw new AuthenticationRequiredException("Authentication is required.");
        }

        String token = authorization.substring(BEARER_PREFIX.length()).trim();
        if (token.isBlank()) {
            throw new AuthenticationRequiredException("Authentication is required.");
        }

        SessionRecord session = sessions.get(token);
        if (session == null || session.expiresAt().isBefore(Instant.now())) {
            sessions.remove(token);
            throw new AuthenticationRequiredException("Session expired. Please log in again.");
        }
        return session.username();
    }

    private boolean matchesPassword(UserEntity user, String password) {
        String stored = user.getPasswordHash();
        if (stored == null || stored.isBlank() || "N/A".equalsIgnoreCase(stored)) {
            return DEFAULT_PASSWORD.equals(password);
        }
        return stored.equals(password);
    }

    private void assertActive(UserEntity user) {
        if (!"A".equalsIgnoreCase(user.getStatus())) {
            throw new AuthenticationRequiredException("Current account is disabled.");
        }
    }

    private record SessionRecord(String username, Instant expiresAt) {
    }
}
