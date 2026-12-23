package com.kuraflow.auth.service;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers(disabledWithoutDocker = true)
class RedisPasswordResetStoreTest {

    private static final Duration TTL = Duration.ofMinutes(30);
    private static final Duration COOLDOWN = Duration.ofMinutes(1);

    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    private static LettuceConnectionFactory connectionFactory;
    private static StringRedisTemplate redis;
    private static RedisPasswordResetStore store;

    @BeforeAll
    static void connect() {
        connectionFactory = new LettuceConnectionFactory(
                new RedisStandaloneConfiguration(REDIS.getHost(), REDIS.getMappedPort(6379)));
        connectionFactory.afterPropertiesSet();
        redis = new StringRedisTemplate(connectionFactory);
        store = new RedisPasswordResetStore(redis);
    }

    @AfterAll
    static void disconnect() {
        connectionFactory.destroy();
    }

    @Test
    void aTokenWorksOnce() {
        UUID userId = UUID.randomUUID();
        assertThat(store.issue(userId, "once", TTL, COOLDOWN)).isTrue();

        assertThat(store.consume("once")).contains(userId);
        assertThat(store.consume("once")).isEmpty();
    }

    @Test
    void onlyOneOfManySimultaneousUsesWins() throws Exception {
        UUID userId = UUID.randomUUID();
        store.issue(userId, "race", TTL, COOLDOWN);

        try (ExecutorService pool = Executors.newFixedThreadPool(8)) {
            Callable<Boolean> use = () -> store.consume("race").isPresent();
            int wins = 0;
            for (Future<Boolean> result : pool.invokeAll(IntStream.range(0, 24).mapToObj(i -> use).toList())) {
                if (result.get()) {
                    wins++;
                }
            }
            assertThat(wins).isEqualTo(1);
        }
    }

    @Test
    void aTokenExpires() {
        store.issue(UUID.randomUUID(), "expiring", TTL, COOLDOWN);

        assertThat(redis.getExpire(RedisPasswordResetStore.TOKEN_PREFIX + "expiring")).isBetween(1L, TTL.toSeconds());
    }

    @Test
    void aNewTokenCancelsTheOldOne() throws InterruptedException {
        UUID userId = UUID.randomUUID();
        store.issue(userId, "old", TTL, Duration.ofSeconds(1));
        Thread.sleep(1200);
        assertThat(store.issue(userId, "new", TTL, COOLDOWN)).isTrue();

        assertThat(store.consume("old")).isEmpty();
        assertThat(store.consume("new")).contains(userId);
    }

    @Test
    void insideTheCooldownTheFirstTokenStays() {
        UUID userId = UUID.randomUUID();
        assertThat(store.issue(userId, "first", TTL, COOLDOWN)).isTrue();
        assertThat(store.issue(userId, "second", TTL, COOLDOWN)).isFalse();

        assertThat(store.consume("second")).isEmpty();
        assertThat(store.consume("first")).contains(userId);
    }

    @Test
    void theCooldownBelongsToOneAccount() {
        assertThat(store.issue(UUID.randomUUID(), "a", TTL, COOLDOWN)).isTrue();
        assertThat(store.issue(UUID.randomUUID(), "b", TTL, COOLDOWN)).isTrue();
    }
}
