package com.kuraflow.auth.controller;

import com.kuraflow.auth.exception.GlobalExceptionHandler;
import com.kuraflow.auth.exception.InvalidResetTokenException;
import com.kuraflow.auth.service.AuthService;
import com.kuraflow.auth.service.PasswordResetService;
import com.kuraflow.auth.util.JwtUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Duration;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class PasswordResetEndpointsTest {

    @Mock
    private AuthService authService;
    @Mock
    private PasswordResetService passwordResetService;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        SessionCookies cookies = new SessionCookies(new JwtUtils("test-secret-that-is-at-least-32-bytes-long", Duration.ofMinutes(15), Duration.ofDays(7)), true, "");
        mvc = MockMvcBuilders.standaloneSetup(new AuthController(authService, passwordResetService, cookies))
                .setControllerAdvice(new GlobalExceptionHandler(cookies))
                .build();
    }

    @Test
    void askingForALinkAnswersWithoutDetails() throws Exception {
        send("/api/auth/forgot-password", "{\"email\":\"hana@kuraflow.com\"}")
                .andExpect(status().isAccepted())
                .andExpect(content().string(""));

        verify(passwordResetService).requestReset("hana@kuraflow.com");
    }

    @Test
    void aNewPasswordIsAccepted() throws Exception {
        send("/api/auth/reset-password", "{\"token\":\"abc\",\"password\":\"new-password\"}")
                .andExpect(status().isNoContent());

        verify(passwordResetService).resetPassword("abc", "new-password");
    }

    @Test
    void aShortPasswordDoesNotUseUpTheLink() throws Exception {
        send("/api/auth/reset-password", "{\"token\":\"abc\",\"password\":\"short\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.password").exists());

        verifyNoInteractions(passwordResetService);
    }

    @Test
    void aUsedOrExpiredLinkIsABadRequest() throws Exception {
        doThrow(new InvalidResetTokenException()).when(passwordResetService).resetPassword("old", "new-password");

        send("/api/auth/reset-password", "{\"token\":\"old\",\"password\":\"new-password\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This link was already used or has expired"));
    }

    private ResultActions send(String path, String json) throws Exception {
        return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
