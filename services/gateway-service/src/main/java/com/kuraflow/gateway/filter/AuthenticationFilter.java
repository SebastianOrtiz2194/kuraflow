package com.kuraflow.gateway.filter;

import com.kuraflow.gateway.util.JwtUtil;
import io.jsonwebtoken.Claims;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.HttpCookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class AuthenticationFilter extends AbstractGatewayFilterFactory<AuthenticationFilter.Config> {

    /** Exchange attribute with the user's id, set only after the token has been checked. */
    public static final String USER_ID_ATTR = AuthenticationFilter.class.getName() + ".userId";

    /** Set by auth-service when a learner signs in on the web. */
    static final String ACCESS_COOKIE = "kf_access";

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtUtil jwtUtil;

    public AuthenticationFilter(JwtUtil jwtUtil) {
        super(Config.class);
        this.jwtUtil = jwtUtil;
    }

    @Override
    public GatewayFilter apply(Config config) {
        return (exchange, chain) -> {
            String token = accessToken(exchange.getRequest());
            if (token == null) {
                return onError(exchange, "Missing access token", HttpStatus.UNAUTHORIZED);
            }

            try {
                Claims claims = jwtUtil.validateAccessToken(token);
                exchange.getAttributes().put(USER_ID_ATTR, jwtUtil.userId(claims));
                ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                        .header("X-Auth-User", claims.getSubject())
                        .headers(headers -> {
                            headers.setBearerAuth(token);
                            headers.remove(HttpHeaders.COOKIE);
                        })
                        .build();

                exchange = exchange.mutate().request(mutatedRequest).build();

            } catch (Exception e) {
                return onError(exchange, "Unauthorized access", HttpStatus.UNAUTHORIZED);
            }
            return chain.filter(exchange);
        };
    }

    private static String accessToken(ServerHttpRequest request) {
        String header = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (header != null) {
            return header.startsWith(BEARER_PREFIX) ? header.substring(BEARER_PREFIX.length()) : null;
        }
        HttpCookie cookie = request.getCookies().getFirst(ACCESS_COOKIE);
        return cookie == null ? null : cookie.getValue();
    }

    private Mono<Void> onError(ServerWebExchange exchange, String err, HttpStatus httpStatus) {
        exchange.getResponse().setStatusCode(httpStatus);
        return exchange.getResponse().setComplete();
    }

    public static class Config {
    }
}
