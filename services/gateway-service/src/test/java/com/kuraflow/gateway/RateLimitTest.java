package com.kuraflow.gateway;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import reactor.netty.DisposableServer;
import reactor.netty.http.server.HttpServer;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;
import java.util.function.IntFunction;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers(disabledWithoutDocker = true)
@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT,
        properties = {"jwt.secret=" + RateLimitTest.SECRET, "app.trusted-proxies=1"})
class RateLimitTest {

    static final String SECRET = "test-secret-that-is-at-least-32-bytes-long";

    private static final int MORE_THAN_ANY_LIMIT = 60;

    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    private static final DisposableServer SERVICES = HttpServer.create()
            .handle((request, response) -> response.status(200).send())
            .bindNow();

    @Autowired
    private WebTestClient client;

    @Autowired
    private ReactiveStringRedisTemplate redis;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", REDIS::getHost);
        registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
        for (String service : new String[]{"auth", "user", "content", "progress", "gamification"}) {
            registry.add("app.services." + service, () -> "http://localhost:" + SERVICES.port());
        }
    }

    @BeforeEach
    void forgetEarlierRequests() {
        redis.getConnectionFactory().getReactiveConnection().serverCommands().flushAll().block();
    }

    @AfterAll
    static void stopServices() {
        SERVICES.disposeNow();
    }

    @Test
    void signInIsLimitedByAddressWhateverTheHeadersSay() {
        long accepted = accepted(i -> signIn("198.51.100.7")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + i));

        assertThat(accepted).isBetween(10L, 12L);
    }

    @Test
    void onlyTheAddressAddedByTheTrustedProxyCounts() {
        assertThat(accepted(i -> signIn("203.0.113." + i + ", 198.51.100.7"))).isBetween(10L, 12L);

        assertThat(status(signIn("198.51.100.8"))).isEqualTo(HttpStatus.OK);
    }

    @Test
    void renewingASessionDoesNotUseUpSignInAttempts() {
        long renewals = accepted(i -> client.post().uri("/api/auth/refresh")
                .header("X-Forwarded-For", "198.51.100.7"));

        assertThat(renewals).isGreaterThanOrEqualTo(20);
        assertThat(accepted(i -> signIn("198.51.100.7"))).isBetween(10L, 12L);
    }

    @Test
    void savingProgressIsLimitedPerUserEvenWithANewToken() {
        UUID busyLearner = UUID.randomUUID();

        assertThat(accepted(i -> review(token(busyLearner, i)))).isBetween(30L, 40L);
        assertThat(status(review(token(UUID.randomUUID(), 0)))).isEqualTo(HttpStatus.OK);
    }

    @Test
    void readingProgressIsNotLimited() {
        String token = token(UUID.randomUUID(), 0);

        assertThat(accepted(i -> client.get().uri("/api/progress").headers(h -> h.setBearerAuth(token))))
                .isEqualTo(MORE_THAN_ANY_LIMIT);
    }

    private WebTestClient.RequestHeadersSpec<?> signIn(String forwardedFor) {
        return client.post().uri("/api/auth/login").header("X-Forwarded-For", forwardedFor);
    }

    private WebTestClient.RequestHeadersSpec<?> review(String token) {
        return client.method(HttpMethod.POST).uri("/api/progress/srs/cards/{id}/review", UUID.randomUUID())
                .headers(h -> h.setBearerAuth(token));
    }

    private static long accepted(IntFunction<WebTestClient.RequestHeadersSpec<?>> request) {
        return IntStream.range(0, MORE_THAN_ANY_LIMIT)
                .filter(i -> status(request.apply(i)) == HttpStatus.OK)
                .count();
    }

    private static HttpStatus status(WebTestClient.RequestHeadersSpec<?> request) {
        return HttpStatus.valueOf(request.exchange().returnResult(Void.class).getStatus().value());
    }

    private static String token(UUID userId, int serial) {
        return Jwts.builder()
                .subject("learner@kuraflow.dev")
                .id(String.valueOf(serial))
                .claim("typ", "access")
                .claim("userId", userId.toString())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }
}
