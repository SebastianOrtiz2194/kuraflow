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

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers(disabledWithoutDocker = true)
class RedisRefreshTokenStoreTest {

    private static final Duration TTL = Duration.ofMinutes(10);
    private static final UUID USER = UUID.randomUUID();

    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    private static LettuceConnectionFactory connectionFactory;
    private static StringRedisTemplate redis;
    private static RedisRefreshTokenStore store;

    @BeforeAll
    static void connect() {
        connectionFactory = new LettuceConnectionFactory(
                new RedisStandaloneConfiguration(REDIS.getHost(), REDIS.getMappedPort(6379)));
        connectionFactory.afterPropertiesSet();
        redis = new StringRedisTemplate(connectionFactory);
        store = new RedisRefreshTokenStore(redis);
    }

    @AfterAll
    static void disconnect() {
        connectionFactory.destroy();
    }

    @Test
    void rotatesTheCurrentToken() {
        store.create(USER, "s1", "t1", TTL);

        assertThat(store.rotateOrRevokeSession(USER, "s1", "t1", "t2", TTL)).contains("t2");
        assertThat(store.rotateOrRevokeSession(USER, "s1", "t2", "t3", TTL)).contains("t3");
        assertThat(redis.getExpire(RedisRefreshTokenStore.KEY_PREFIX + "s1")).isPositive();
    }

    @Test
    void reusingAnOldTokenRevokesTheWholeSession() {
        store.create(USER, "s2", "t1", TTL);
        assertThat(store.rotateOrRevokeSession(USER, "s2", "t1", "t2", TTL)).contains("t2");
        redis.delete(RedisRefreshTokenStore.PREVIOUS_PREFIX + "s2");

        assertThat(store.rotateOrRevokeSession(USER, "s2", "t1", "t3", TTL)).isEmpty();
        assertThat(store.rotateOrRevokeSession(USER, "s2", "t2", "t4", TTL)).isEmpty();
    }

    @Test
    void theTokenBeforeGetsTheSameAnswerForHalfAMinute() {
        store.create(USER, "s4", "t1", TTL);
        assertThat(store.rotateOrRevokeSession(USER, "s4", "t1", "t2", TTL)).contains("t2");

        assertThat(store.rotateOrRevokeSession(USER, "s4", "t1", "t3", TTL)).contains("t2");
        assertThat(redis.getExpire(RedisRefreshTokenStore.PREVIOUS_PREFIX + "s4")).isBetween(1L, 30L);
        assertThat(store.rotateOrRevokeSession(USER, "s4", "t2", "t4", TTL)).contains("t4");
    }

    @Test
    void anOlderTokenRevokesTheSessionAtOnce() {
        store.create(USER, "s5", "t1", TTL);
        assertThat(store.rotateOrRevokeSession(USER, "s5", "t1", "t2", TTL)).contains("t2");
        assertThat(store.rotateOrRevokeSession(USER, "s5", "t2", "t3", TTL)).contains("t3");

        assertThat(store.rotateOrRevokeSession(USER, "s5", "t1", "t4", TTL)).isEmpty();
        assertThat(store.rotateOrRevokeSession(USER, "s5", "t2", "t4", TTL)).isEmpty();
    }

    @Test
    void aClosedSessionHasNoSecondChance() {
        store.create(USER, "s6", "t1", TTL);
        assertThat(store.rotateOrRevokeSession(USER, "s6", "t1", "t2", TTL)).contains("t2");
        store.revoke("s6");

        assertThat(store.rotateOrRevokeSession(USER, "s6", "t1", "t3", TTL)).isEmpty();
    }

    @Test
    void revokedOrUnknownSessionsCannotRotate() {
        store.create(USER, "s3", "t1", TTL);
        store.revoke("s3");

        assertThat(store.rotateOrRevokeSession(USER, "s3", "t1", "t2", TTL)).isEmpty();
        assertThat(store.rotateOrRevokeSession(USER, "never-created", "t1", "t2", TTL)).isEmpty();
    }

    @Test
    void revokingAUserClosesAllTheirSessionsAndNobodyElses() {
        UUID hana = UUID.randomUUID();
        UUID ken = UUID.randomUUID();
        store.create(hana, "hana-phone", "t1", TTL);
        store.create(hana, "hana-laptop", "t1", TTL);
        store.create(ken, "ken-phone", "t1", TTL);
        assertThat(store.rotateOrRevokeSession(hana, "hana-laptop", "t1", "t2", TTL)).contains("t2");

        store.revokeAll(hana);

        assertThat(store.rotateOrRevokeSession(hana, "hana-phone", "t1", "t2", TTL)).isEmpty();
        assertThat(store.rotateOrRevokeSession(hana, "hana-laptop", "t2", "t3", TTL)).isEmpty();
        assertThat(store.rotateOrRevokeSession(ken, "ken-phone", "t1", "t2", TTL)).contains("t2");
    }

    @Test
    void theListOfSessionsForgetsExpiredOnes() throws InterruptedException {
        UUID hana = UUID.randomUUID();
        store.create(hana, "short", "t1", Duration.ofSeconds(1));
        Thread.sleep(2100);
        store.create(hana, "long", "t1", TTL);

        assertThat(redis.opsForZSet().range(RedisRefreshTokenStore.USER_PREFIX + hana, 0, -1)).containsExactly("long");
    }
}
