package com.kuraflow.auth.service;

import com.kuraflow.auth.entity.UserCredential;
import com.kuraflow.auth.exception.InvalidResetTokenException;
import com.kuraflow.auth.repository.UserCredentialRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    private static final Duration LINK_TTL = Duration.ofMinutes(30);
    private static final Duration COOLDOWN = Duration.ofMinutes(1);
    private static final UUID USER_ID = UUID.randomUUID();
    private static final String EMAIL = "hana@kuraflow.com";

    @Mock
    private UserCredentialRepository users;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private PasswordResetStore resetStore;
    @Mock
    private RefreshTokenStore refreshTokenStore;
    @Mock
    private PasswordResetMailer mailer;

    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        service = new PasswordResetService(users, passwordEncoder, resetStore, refreshTokenStore, mailer, LINK_TTL, COOLDOWN);
    }

    @Test
    @DisplayName("Request: emails a new token and stores only its hash")
    void request_EmailsTokenAndStoresHash() {
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(account()));
        when(resetStore.issue(eq(USER_ID), anyString(), eq(LINK_TTL), eq(COOLDOWN))).thenReturn(true);

        service.requestReset(EMAIL);

        ArgumentCaptor<String> stored = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> emailed = ArgumentCaptor.forClass(String.class);
        verify(resetStore).issue(eq(USER_ID), stored.capture(), eq(LINK_TTL), eq(COOLDOWN));
        verify(mailer).sendResetLink(eq(EMAIL), emailed.capture(), eq(LINK_TTL));
        assertThat(emailed.getValue()).hasSize(43).matches("[A-Za-z0-9_-]+");
        assertThat(stored.getValue()).isNotEqualTo(emailed.getValue());

        when(resetStore.consume(stored.getValue())).thenReturn(Optional.of(USER_ID));
        when(users.findById(USER_ID)).thenReturn(Optional.of(account()));
        service.resetPassword(emailed.getValue(), "new-password");
        verify(resetStore).consume(stored.getValue());
    }

    @Test
    @DisplayName("Request: every request gets a different token")
    void request_TokensAreUnique() {
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(account()));
        when(resetStore.issue(any(), anyString(), any(), any())).thenReturn(true);

        service.requestReset(EMAIL);
        service.requestReset(EMAIL);

        ArgumentCaptor<String> emailed = ArgumentCaptor.forClass(String.class);
        verify(mailer, times(2)).sendResetLink(eq(EMAIL), emailed.capture(), any());
        assertThat(emailed.getAllValues()).doesNotHaveDuplicates();
    }

    @Test
    @DisplayName("Request: an unknown email sends nothing and raises nothing")
    void request_UnknownEmail() {
        when(users.findByEmail("nobody@kuraflow.com")).thenReturn(Optional.empty());

        service.requestReset("nobody@kuraflow.com");

        verifyNoInteractions(resetStore, mailer);
    }

    @Test
    @DisplayName("Request: a second request inside the cooldown sends no email")
    void request_InsideCooldown() {
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(account()));
        when(resetStore.issue(any(), anyString(), any(), any())).thenReturn(false);

        service.requestReset(EMAIL);

        verifyNoInteractions(mailer);
    }

    @Test
    @DisplayName("Reset: changes only the password, then closes every session and tells the owner")
    void reset_ChangesPasswordThenClosesSessions() {
        when(resetStore.consume(anyString())).thenReturn(Optional.of(USER_ID));
        when(users.findById(USER_ID)).thenReturn(Optional.of(account()));
        when(passwordEncoder.encode("new-password")).thenReturn("new-hash");

        service.resetPassword("token", "new-password");

        InOrder order = inOrder(users, refreshTokenStore, mailer);
        order.verify(users).updatePasswordHash(eq(USER_ID), eq("new-hash"), any());
        order.verify(refreshTokenStore).revokeAll(USER_ID);
        order.verify(mailer).sendPasswordChanged(EMAIL);
        verify(users, never()).save(any());
    }

    @Test
    @DisplayName("Reset: an unknown, used or expired token changes nothing")
    void reset_InvalidToken() {
        when(resetStore.consume(anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.resetPassword("token", "new-password"))
                .isInstanceOf(InvalidResetTokenException.class);

        verifyNoInteractions(users, refreshTokenStore, mailer);
    }

    @Test
    @DisplayName("Reset: a token for a deleted account is invalid")
    void reset_DeletedAccount() {
        when(resetStore.consume(anyString())).thenReturn(Optional.of(USER_ID));
        when(users.findById(USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.resetPassword("token", "new-password"))
                .isInstanceOf(InvalidResetTokenException.class);

        verifyNoInteractions(refreshTokenStore, mailer);
    }

    private static UserCredential account() {
        return UserCredential.builder().id(USER_ID).email(EMAIL).displayName("Hana").build();
    }
}
