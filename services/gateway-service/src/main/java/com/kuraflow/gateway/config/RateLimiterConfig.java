package com.kuraflow.gateway.config;

import com.kuraflow.gateway.filter.AuthenticationFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.support.ServerWebExchangeUtils;
import org.springframework.cloud.gateway.support.ipresolver.RemoteAddressResolver;
import org.springframework.cloud.gateway.support.ipresolver.XForwardedRemoteAddressResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import reactor.core.publisher.Mono;

@Configuration
public class RateLimiterConfig {

    /**
     * Counts requests per user once the token has been checked, and per address before that.
     * The route id is part of the key because the Redis limiter would otherwise share one counter
     * between routes that have different limits.
     */
    @Bean
    public KeyResolver callerKeyResolver(@Value("${app.trusted-proxies}") int trustedProxies) {
        RemoteAddressResolver addressResolver = trustedProxies > 0
                ? XForwardedRemoteAddressResolver.maxTrustedIndex(trustedProxies)
                : new RemoteAddressResolver() { };

        return exchange -> {
            Route route = exchange.getRequiredAttribute(ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR);
            String userId = exchange.getAttribute(AuthenticationFilter.USER_ID_ATTR);
            String caller = userId != null
                    ? "user:" + userId
                    : "address:" + addressResolver.resolve(exchange).getAddress().getHostAddress();
            return Mono.just(route.getId() + ":" + caller);
        };
    }
}
