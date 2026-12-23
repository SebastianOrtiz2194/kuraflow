package com.kuraflow.gateway.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
public class JwtUtil {

    static final int MIN_SECRET_BYTES = 32;
    static final String TOKEN_TYPE_CLAIM = "typ";
    static final String ACCESS_TOKEN = "access";
    static final String USER_ID_CLAIM = "userId";

    private static final String HOW_TO_FIX = "Set JWT_SECRET to the same random value, at least "
            + MIN_SECRET_BYTES + " bytes long, in every service (openssl rand -base64 48).";

    private final JwtParser jwtParser;

    public JwtUtil(@Value("${jwt.secret:}") String secret) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("The JWT secret (jwt.secret / JWT_SECRET) is not set. " + HOW_TO_FIX);
        }
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("The JWT secret (jwt.secret / JWT_SECRET) is " + keyBytes.length
                    + " bytes long; HS256 needs at least " + MIN_SECRET_BYTES + ". " + HOW_TO_FIX);
        }
        this.jwtParser = Jwts.parser().verifyWith(Keys.hmacShaKeyFor(keyBytes)).build();
    }

    public Claims validateAccessToken(String token) {
        Claims claims = jwtParser.parseSignedClaims(token).getPayload();
        if (!ACCESS_TOKEN.equals(claims.get(TOKEN_TYPE_CLAIM, String.class))) {
            throw new JwtException("Not an access token");
        }
        return claims;
    }

    public String userId(Claims claims) {
        return claims.get(USER_ID_CLAIM, String.class);
    }
}
