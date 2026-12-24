package com.kuraflow.shared.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtParser accessTokenParser;

    public JwtAuthenticationFilter(@Value("${jwt.secret:}") String secret) {
        this.accessTokenParser = Jwts.parser()
                .verifyWith(JwtSecrets.hmacKey(secret))
                .require(JwtClaims.TOKEN_TYPE, JwtClaims.ACCESS_TOKEN)
                .build();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith(BEARER_PREFIX)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            authenticate(authHeader.substring(BEARER_PREFIX.length()), request)
                    .ifPresent(SecurityContextHolder.getContext()::setAuthentication);
        }
        filterChain.doFilter(request, response);
    }

    private Optional<Authentication> authenticate(String token, HttpServletRequest request) {
        try {
            Claims claims = accessTokenParser.parseSignedClaims(token).getPayload();

            String email = claims.getSubject();
            String userIdStr = claims.get(JwtClaims.USER_ID, String.class);
            if (email == null || userIdStr == null) {
                return Optional.empty();
            }

            UUID userId = UUID.fromString(userIdStr);
            CustomUserDetails userDetails = new CustomUserDetails(userId, email, "", claims.get(JwtClaims.NAME, String.class));
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    userDetails, null, Collections.emptyList()
            );
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            log.debug("Successfully authenticated user {} ({})", userId, email);
            return Optional.of(authentication);
        } catch (JwtException | IllegalArgumentException e) {
            log.debug("Ignoring invalid JWT: {}", e.getMessage());
            return Optional.empty();
        }
    }
}
