package com.kuraflow.auth.service;

import com.kuraflow.auth.dto.LoginRequest;
import com.kuraflow.auth.dto.RegisterRequest;
import com.kuraflow.auth.entity.UserCredential;
import com.kuraflow.auth.exception.InvalidRefreshTokenException;
import com.kuraflow.auth.repository.UserCredentialRepository;
import com.kuraflow.auth.util.JwtUtils;
import com.kuraflow.auth.util.JwtUtils.RefreshTokenClaims;
import com.kuraflow.shared.event.UserRegisteredEvent;
import com.kuraflow.shared.outbox.Outbox;
import com.kuraflow.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserCredentialRepository userCredentialRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final RefreshTokenStore refreshTokenStore;
    private final Outbox outbox;

    @Value("${app.kafka.topics.user-registered}")
    private String userRegisteredTopic;

    @Transactional
    public SessionTokens register(RegisterRequest request) {
        if (userCredentialRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already in use: " + request.getEmail());
        }

        UUID userId = UUID.randomUUID();
        UserCredential credential = UserCredential.builder()
                .id(userId)
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .authProvider("local")
                .build();

        userCredentialRepository.save(credential);

        outbox.add(userRegisteredTopic, userId.toString(), UserRegisteredEvent.class.getName(), UserRegisteredEvent.builder()
                .userId(userId)
                .email(credential.getEmail())
                .displayName(request.getDisplayName())
                .authProvider(credential.getAuthProvider())
                .timestamp(Instant.now())
                .build());

        return startSession(new CustomUserDetails(userId, credential.getEmail(), credential.getPasswordHash(), request.getDisplayName()));
    }

    public SessionTokens login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );
        return startSession(asCustomUser(authentication.getPrincipal()));
    }

    public SessionTokens refresh(String refreshToken) {
        RefreshTokenClaims claims = jwtUtils.parseRefreshToken(refreshToken);

        CustomUserDetails user;
        try {
            user = asCustomUser(userDetailsService.loadUserByUsername(claims.email()));
        } catch (UsernameNotFoundException e) {
            refreshTokenStore.revoke(claims.sessionId());
            throw new InvalidRefreshTokenException("Refresh token is invalid or has been revoked");
        }

        String nextTokenId = refreshTokenStore.rotateOrRevokeSession(
                user.getId(), claims.sessionId(), claims.tokenId(), UUID.randomUUID().toString(), jwtUtils.refreshTokenTtl()
        ).orElseThrow(() -> {
            log.warn("Rejected a reused or revoked refresh token; session {} is revoked", claims.sessionId());
            return new InvalidRefreshTokenException("Refresh token is invalid or has been revoked");
        });

        return tokens(user, claims.sessionId(), nextTokenId);
    }

    public void logout(String refreshToken) {
        try {
            refreshTokenStore.revoke(jwtUtils.parseRefreshToken(refreshToken).sessionId());
        } catch (InvalidRefreshTokenException e) {
            log.debug("Logout with an invalid or expired refresh token: nothing to revoke");
        }
    }

    private SessionTokens startSession(CustomUserDetails user) {
        String sessionId = UUID.randomUUID().toString();
        String tokenId = UUID.randomUUID().toString();
        refreshTokenStore.create(user.getId(), sessionId, tokenId, jwtUtils.refreshTokenTtl());

        return tokens(user, sessionId, tokenId);
    }

    private SessionTokens tokens(CustomUserDetails user, String sessionId, String tokenId) {
        return new SessionTokens(
                user.getEmail(),
                jwtUtils.generateAccessToken(user.getId(), user.getEmail(), user.getName()),
                jwtUtils.generateRefreshToken(user.getEmail(), sessionId, tokenId));
    }

    private static CustomUserDetails asCustomUser(Object principal) {
        if (principal instanceof CustomUserDetails user) {
            return user;
        }
        throw new IllegalStateException("Unexpected principal type: "
                + (principal == null ? "null" : principal.getClass().getName()));
    }
}
