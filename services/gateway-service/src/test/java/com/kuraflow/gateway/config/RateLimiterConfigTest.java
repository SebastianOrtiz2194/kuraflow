package com.kuraflow.gateway.config;

import com.kuraflow.gateway.filter.AuthenticationFilter;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.support.ServerWebExchangeUtils;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;

import java.net.InetSocketAddress;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimiterConfigTest {

    private final RateLimiterConfig config = new RateLimiterConfig();

    @Test
    void ignoresForwardedAddressesWithoutATrustedProxy() {
        assertThat(key(0, exchange("sign-in", "203.0.113.1"))).isEqualTo("sign-in:address:198.51.100.7");
    }

    @Test
    void usesTheAddressTheTrustedProxySaw() {
        assertThat(key(1, exchange("sign-in", "203.0.113.1, 203.0.113.2"))).isEqualTo("sign-in:address:203.0.113.2");
        assertThat(key(2, exchange("sign-in", "203.0.113.1, 203.0.113.2"))).isEqualTo("sign-in:address:203.0.113.1");
    }

    @Test
    void countsSignedInUsersByIdAndEachRouteSeparately() {
        MockServerWebExchange exchange = exchange("reviews", "203.0.113.1");
        exchange.getAttributes().put(AuthenticationFilter.USER_ID_ATTR, "user-1");

        assertThat(key(0, exchange)).isEqualTo("reviews:user:user-1");
    }

    private String key(int trustedProxies, MockServerWebExchange exchange) {
        return config.callerKeyResolver(trustedProxies).resolve(exchange).block();
    }

    private static MockServerWebExchange exchange(String routeId, String forwardedFor) {
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.post("/")
                .remoteAddress(new InetSocketAddress("198.51.100.7", 50_000))
                .header("X-Forwarded-For", forwardedFor));
        exchange.getAttributes().put(ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR,
                Route.async().id(routeId).uri("http://localhost").predicate(e -> true).build());
        return exchange;
    }
}
