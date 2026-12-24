package com.kuraflow.gateway;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;
import reactor.core.publisher.Mono;
import reactor.netty.DisposableServer;
import reactor.netty.http.server.HttpServer;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties = "jwt.secret=" + SessionCookieTest.SECRET)
class SessionCookieTest {

    static final String SECRET = "test-secret-that-is-at-least-32-bytes-long";

    private static final DisposableServer USER_SERVICE = HttpServer.create()
            .handle((request, response) -> response.sendString(Mono.just(
                    request.requestHeaders().get(HttpHeaders.AUTHORIZATION) + "|" + request.requestHeaders().get(HttpHeaders.COOKIE))))
            .bindNow();

    @Autowired
    private WebTestClient client;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("app.services.user", () -> "http://localhost:" + USER_SERVICE.port());
    }

    @AfterAll
    static void stopUserService() {
        USER_SERVICE.disposeNow();
    }

    @Test
    @DisplayName("The cookie signs the request, and the service gets the token without the cookie")
    void theCookieIsEnough() {
        String token = token("access");

        client.get().uri("/api/users/me").cookie("kf_access", token)
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class).isEqualTo("Bearer " + token + "|null");
    }

    @Test
    @DisplayName("The header still works, and goes before the cookie")
    void theHeaderGoesFirst() {
        String token = token("access");

        client.get().uri("/api/users/me").cookie("kf_access", "old").headers(h -> h.setBearerAuth(token))
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class).isEqualTo("Bearer " + token + "|null");
    }

    @Test
    @DisplayName("Without a valid access token the answer is 401")
    void otherwiseUnauthorized() {
        client.get().uri("/api/users/me").exchange().expectStatus().isUnauthorized();
        client.get().uri("/api/users/me").cookie("kf_access", token("refresh")).exchange().expectStatus().isUnauthorized();
    }

    @Test
    @DisplayName("Another site can't use the cookie")
    void otherSitesAreRefused() {
        client.post().uri("/api/users/me/following/{id}", UUID.randomUUID())
                .cookie("kf_access", token("access"))
                .header(HttpHeaders.ORIGIN, "https://example.org")
                .exchange()
                .expectStatus().isEqualTo(HttpStatus.FORBIDDEN);
    }

    private static String token(String type) {
        return Jwts.builder()
                .subject("learner@kuraflow.dev")
                .claim("typ", type)
                .claim("userId", UUID.randomUUID().toString())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }
}
