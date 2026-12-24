package com.kuraflow.auth.controller;

import com.kuraflow.auth.exception.GlobalExceptionHandler;
import com.kuraflow.auth.exception.InvalidRefreshTokenException;
import com.kuraflow.auth.service.AuthService;
import com.kuraflow.auth.service.PasswordResetService;
import com.kuraflow.auth.service.SessionTokens;
import com.kuraflow.auth.util.JwtUtils;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class SessionEndpointsTest {

    private static final SessionTokens TOKENS = new SessionTokens("hana@kuraflow.com", "access-token", "refresh-token");

    @Mock
    private AuthService authService;
    @Mock
    private PasswordResetService passwordResetService;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        JwtUtils jwtUtils = new JwtUtils("test-secret-that-is-at-least-32-bytes-long", Duration.ofMinutes(15), Duration.ofDays(7));
        SessionCookies cookies = new SessionCookies(jwtUtils, true, "");
        mvc = MockMvcBuilders.standaloneSetup(new AuthController(authService, passwordResetService, cookies))
                .setControllerAdvice(new GlobalExceptionHandler(cookies))
                .build();
    }

    @Test
    @DisplayName("Signing in puts the tokens in cookies that scripts can't read, and not in the body")
    void signInSetsCookies() throws Exception {
        when(authService.login(any())).thenReturn(TOKENS);

        List<String> cookies = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"hana@kuraflow.com\",\"password\":\"Password123!\"}"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"email\":\"hana@kuraflow.com\"}", true))
                .andReturn().getResponse().getHeaders(HttpHeaders.SET_COOKIE);

        assertThat(cookies).hasSize(3).allSatisfy(cookie -> assertThat(cookie).contains("Secure", "SameSite=Lax"));
        assertThat(cookies.get(0)).startsWith("kf_access=access-token; Path=/; Max-Age=900;").contains("HttpOnly");
        assertThat(cookies.get(1)).startsWith("kf_refresh=refresh-token; Path=/api/auth; Max-Age=604800;").contains("HttpOnly");
        assertThat(cookies.get(2)).startsWith("kf_session=").contains("Max-Age=604800").doesNotContain("HttpOnly");
        long expiresAt = Long.parseLong(cookies.get(2).replaceAll("kf_session=(\\d+);.*", "$1"));
        assertThat(expiresAt).isBetween(Instant.now().getEpochSecond() + 880, Instant.now().getEpochSecond() + 900);
    }

    @Test
    @DisplayName("A name that doesn't fit in the profile makes no account")
    void refusesLongNames() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"hana@kuraflow.com\",\"password\":\"Password123!\",\"displayName\":\"" + "a".repeat(101) + "\"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(authService);
    }

    @Test
    @DisplayName("Refreshing reads the token from its cookie")
    void refreshUsesTheCookie() throws Exception {
        when(authService.refresh("old-token")).thenReturn(TOKENS);

        mvc.perform(post("/api/auth/refresh").cookie(new Cookie("kf_refresh", "old-token"))).andExpect(status().isOk());
    }

    @Test
    @DisplayName("A session that can't be renewed deletes its cookies")
    void rejectedRefreshDeletesTheCookies() throws Exception {
        when(authService.refresh("")).thenThrow(new InvalidRefreshTokenException("missing"));

        List<String> cookies = mvc.perform(post("/api/auth/refresh"))
                .andExpect(status().isUnauthorized())
                .andReturn().getResponse().getHeaders(HttpHeaders.SET_COOKIE);

        assertDeleted(cookies);
    }

    @Test
    @DisplayName("Logging out closes the session and deletes its cookies")
    void logoutDeletesTheCookies() throws Exception {
        List<String> cookies = mvc.perform(post("/api/auth/logout").cookie(new Cookie("kf_refresh", "current")))
                .andExpect(status().isNoContent())
                .andReturn().getResponse().getHeaders(HttpHeaders.SET_COOKIE);

        verify(authService).logout("current");
        assertDeleted(cookies);
    }

    private static void assertDeleted(List<String> cookies) {
        assertThat(cookies).extracting(cookie -> cookie.substring(0, cookie.indexOf(';')))
                .containsExactly("kf_access=", "kf_refresh=", "kf_session=");
        assertThat(cookies).allSatisfy(cookie -> assertThat(cookie).contains("Max-Age=0"));
    }
}
