package com.kuraflow.auth.controller;

import com.kuraflow.auth.service.SessionTokens;
import com.kuraflow.auth.util.JwtUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;

/** Keeps the tokens in cookies that page scripts can't read. */
@Component
public class SessionCookies {

    /** Sent with every request; the gateway reads it. */
    static final String ACCESS = "kf_access";
    /** Sent only to the auth endpoints. */
    static final String REFRESH = "kf_refresh";
    /** Readable by the web app: the second when the access token expires. It lasts as long as the session. */
    static final String SESSION = "kf_session";

    private static final String AUTH_PATH = "/api/auth";

    private final JwtUtils jwtUtils;
    private final boolean secure;
    private final String domain;

    public SessionCookies(JwtUtils jwtUtils,
                          @Value("${app.cookies.secure:true}") boolean secure,
                          @Value("${app.cookies.domain:}") String domain) {
        this.jwtUtils = jwtUtils;
        this.secure = secure;
        this.domain = domain.isBlank() ? null : domain;
    }

    HttpHeaders start(SessionTokens tokens) {
        long expiresAt = Instant.now().plus(jwtUtils.accessTokenTtl()).getEpochSecond();
        return headers(
                cookie(ACCESS, tokens.accessToken(), "/", jwtUtils.accessTokenTtl()).httpOnly(true).build(),
                cookie(REFRESH, tokens.refreshToken(), AUTH_PATH, jwtUtils.refreshTokenTtl()).httpOnly(true).build(),
                cookie(SESSION, String.valueOf(expiresAt), "/", jwtUtils.refreshTokenTtl()).build());
    }

    public HttpHeaders end() {
        return headers(
                cookie(ACCESS, "", "/", Duration.ZERO).httpOnly(true).build(),
                cookie(REFRESH, "", AUTH_PATH, Duration.ZERO).httpOnly(true).build(),
                cookie(SESSION, "", "/", Duration.ZERO).build());
    }

    private ResponseCookie.ResponseCookieBuilder cookie(String name, String value, String path, Duration maxAge) {
        return ResponseCookie.from(name, value).path(path).maxAge(maxAge).secure(secure).sameSite("Lax").domain(domain);
    }

    private static HttpHeaders headers(ResponseCookie... cookies) {
        HttpHeaders headers = new HttpHeaders();
        for (ResponseCookie cookie : cookies) {
            headers.add(HttpHeaders.SET_COOKIE, cookie.toString());
        }
        return headers;
    }
}
