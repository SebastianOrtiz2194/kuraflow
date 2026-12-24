package com.kuraflow.auth.util;

import com.kuraflow.auth.exception.InvalidRefreshTokenException;
import com.kuraflow.shared.security.JwtClaims;
import com.kuraflow.shared.security.JwtSecrets;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtUtils {

    private final SecretKey signingKey;
    private final JwtParser parser;
    private final Duration accessTokenTtl;
    private final Duration refreshTokenTtl;

    public JwtUtils(@Value("${jwt.secret:}") String secret,
                    @Value("${jwt.access-token-ttl:15m}") Duration accessTokenTtl,
                    @Value("${jwt.refresh-token-ttl:7d}") Duration refreshTokenTtl) {
        this.signingKey = JwtSecrets.hmacKey(secret);
        this.parser = Jwts.parser().verifyWith(signingKey).build();
        this.accessTokenTtl = accessTokenTtl;
        this.refreshTokenTtl = refreshTokenTtl;
    }

    /** @param name of a new account, or null */
    public String generateAccessToken(UUID userId, String email, String name) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(email)
                .claim(JwtClaims.TOKEN_TYPE, JwtClaims.ACCESS_TOKEN)
                .claim(JwtClaims.USER_ID, userId.toString())
                .claim(JwtClaims.NAME, name)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(accessTokenTtl)))
                .signWith(signingKey)
                .compact();
    }

    public String generateRefreshToken(String email, String sessionId, String tokenId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(email)
                .id(tokenId)
                .claim(JwtClaims.TOKEN_TYPE, JwtClaims.REFRESH_TOKEN)
                .claim(JwtClaims.SESSION_ID, sessionId)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(refreshTokenTtl)))
                .signWith(signingKey)
                .compact();
    }

    public RefreshTokenClaims parseRefreshToken(String token) {
        try {
            Claims claims = parser.parseSignedClaims(token).getPayload();
            String type = claims.get(JwtClaims.TOKEN_TYPE, String.class);
            String sessionId = claims.get(JwtClaims.SESSION_ID, String.class);
            if (!JwtClaims.REFRESH_TOKEN.equals(type) || claims.getSubject() == null
                    || sessionId == null || claims.getId() == null) {
                throw new InvalidRefreshTokenException("Not a refresh token");
            }
            return new RefreshTokenClaims(claims.getSubject(), sessionId, claims.getId());
        } catch (JwtException | IllegalArgumentException e) {
            throw new InvalidRefreshTokenException("Refresh token is invalid or expired", e);
        }
    }

    public Duration accessTokenTtl() {
        return accessTokenTtl;
    }

    public Duration refreshTokenTtl() {
        return refreshTokenTtl;
    }

    public record RefreshTokenClaims(String email, String sessionId, String tokenId) {
    }
}
