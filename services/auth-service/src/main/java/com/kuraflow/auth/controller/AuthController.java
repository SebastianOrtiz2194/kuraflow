package com.kuraflow.auth.controller;

import com.kuraflow.auth.dto.ForgotPasswordRequest;
import com.kuraflow.auth.dto.LoginRequest;
import com.kuraflow.auth.dto.RegisterRequest;
import com.kuraflow.auth.dto.ResetPasswordRequest;
import com.kuraflow.auth.dto.SessionResponse;
import com.kuraflow.auth.service.AuthService;
import com.kuraflow.auth.service.PasswordResetService;
import com.kuraflow.auth.service.SessionTokens;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "JWT-based auth endpoints")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final SessionCookies sessionCookies;

    @PostMapping("/register")
    @Operation(summary = "Register a new user and start a session in cookies")
    public ResponseEntity<SessionResponse> register(@Valid @RequestBody RegisterRequest request) {
        return withSession(authService.register(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate and start a session in cookies")
    public ResponseEntity<SessionResponse> login(@Valid @RequestBody LoginRequest request) {
        return withSession(authService.login(request));
    }

    @GetMapping("/health")
    @Operation(summary = "Health check for auth-service")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("auth-service is running");
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renew the session with the refresh cookie (the old refresh token stops working)")
    public ResponseEntity<SessionResponse> refresh(@CookieValue(name = SessionCookies.REFRESH, defaultValue = "") String refreshToken) {
        return withSession(authService.refresh(refreshToken));
    }

    @PostMapping("/logout")
    @Operation(summary = "Close the session and delete its cookies")
    public ResponseEntity<Void> logout(@CookieValue(name = SessionCookies.REFRESH, defaultValue = "") String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.noContent().headers(sessionCookies.end()).build();
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Email a password reset link (the answer is the same whether or not the account exists)")
    public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.getEmail());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Set a new password with the token from the email (it works once) and close every session")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.getToken(), request.getPassword());
        return ResponseEntity.noContent().headers(sessionCookies.end()).build();
    }

    private ResponseEntity<SessionResponse> withSession(SessionTokens tokens) {
        return ResponseEntity.ok().headers(sessionCookies.start(tokens)).body(new SessionResponse(tokens.email()));
    }
}
