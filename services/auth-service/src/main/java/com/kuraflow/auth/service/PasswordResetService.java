package com.kuraflow.auth.service;

import com.kuraflow.auth.config.AsyncConfig;
import com.kuraflow.auth.entity.UserCredential;
import com.kuraflow.auth.exception.InvalidResetTokenException;
import com.kuraflow.auth.repository.UserCredentialRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Slf4j
@Service
public class PasswordResetService {

    private static final int TOKEN_BYTES = 32;

    private final SecureRandom random = new SecureRandom();
    private final UserCredentialRepository users;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetStore resetStore;
    private final RefreshTokenStore refreshTokenStore;
    private final PasswordResetMailer mailer;
    private final Duration linkTtl;
    private final Duration cooldown;

    public PasswordResetService(UserCredentialRepository users,
                                PasswordEncoder passwordEncoder,
                                PasswordResetStore resetStore,
                                RefreshTokenStore refreshTokenStore,
                                PasswordResetMailer mailer,
                                @Value("${app.password-reset.link-ttl:30m}") Duration linkTtl,
                                @Value("${app.password-reset.cooldown:1m}") Duration cooldown) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.resetStore = resetStore;
        this.refreshTokenStore = refreshTokenStore;
        this.mailer = mailer;
        this.linkTtl = linkTtl;
        this.cooldown = cooldown;
    }

    /** Runs in the background, so the caller gets the same answer in the same time for every email. */
    @Async(AsyncConfig.PASSWORD_RESET_EXECUTOR)
    public void requestReset(String email) {
        users.findByEmail(email).ifPresent(user -> {
            String token = newToken();
            if (resetStore.issue(user.getId(), hash(token), linkTtl, cooldown)) {
                mailer.sendResetLink(user.getEmail(), token, linkTtl);
            } else {
                log.info("Skipped a password reset email for user {}: one was just sent", user.getId());
            }
        });
    }

    public void resetPassword(String token, String newPassword) {
        UUID userId = resetStore.consume(hash(token)).orElseThrow(InvalidResetTokenException::new);
        UserCredential user = users.findById(userId).orElseThrow(InvalidResetTokenException::new);

        users.updatePasswordHash(userId, passwordEncoder.encode(newPassword), OffsetDateTime.now());
        refreshTokenStore.revokeAll(userId);
        log.info("Password changed and sessions closed for user {}", userId);
        mailer.sendPasswordChanged(user.getEmail());
    }

    private String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }
}
