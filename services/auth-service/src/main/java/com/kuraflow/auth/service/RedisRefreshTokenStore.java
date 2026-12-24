package com.kuraflow.auth.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class RedisRefreshTokenStore implements RefreshTokenStore {

    static final String KEY_PREFIX = "auth:refresh-session:";
    static final String USER_PREFIX = "auth:user-sessions:";
    static final String PREVIOUS_PREFIX = "auth:refresh-previous:";

    /** How long the token before the current one still gets an answer. */
    static final Duration LOST_ANSWER_WINDOW = Duration.ofSeconds(30);

    // The user's sessions are kept in a sorted set, by the moment they expire.
    private static final String REMEMBER_SESSION = """
            local now = tonumber(redis.call('TIME')[1])
            redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now)
            redis.call('ZADD', KEYS[2], now + ARGV[2], ARGV[3])
            redis.call('EXPIRE', KEYS[2], ARGV[2])
            """;

    private static final RedisScript<Long> CREATE = new DefaultRedisScript<>("""
            redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
            """ + REMEMBER_SESSION + """
            return 1
            """, Long.class);

    private static final RedisScript<String> ROTATE_OR_REVOKE_SESSION = new DefaultRedisScript<>("""
            local current = redis.call('GET', KEYS[1])
            if current and redis.call('GET', KEYS[3]) == ARGV[4] then
              return current
            end
            if current ~= ARGV[4] then
              redis.call('DEL', KEYS[1])
              redis.call('ZREM', KEYS[2], ARGV[3])
              return nil
            end
            redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
            redis.call('SET', KEYS[3], ARGV[4], 'EX', ARGV[5])
            """ + REMEMBER_SESSION + """
            return ARGV[1]
            """, String.class);

    private static final RedisScript<Long> REVOKE_ALL = new DefaultRedisScript<>("""
            for _, session in ipairs(redis.call('ZRANGE', KEYS[1], 0, -1)) do
              redis.call('DEL', ARGV[1] .. session)
            end
            return redis.call('DEL', KEYS[1])
            """, Long.class);

    private final StringRedisTemplate redis;

    @Override
    public void create(UUID userId, String sessionId, String tokenId, Duration ttl) {
        redis.execute(CREATE, List.of(key(sessionId), userKey(userId)),
                tokenId, String.valueOf(ttl.toSeconds()), sessionId);
    }

    @Override
    public Optional<String> rotateOrRevokeSession(UUID userId, String sessionId, String tokenId, String nextTokenId, Duration ttl) {
        return Optional.ofNullable(redis.execute(ROTATE_OR_REVOKE_SESSION,
                List.of(key(sessionId), userKey(userId), PREVIOUS_PREFIX + sessionId),
                nextTokenId, String.valueOf(ttl.toSeconds()), sessionId, tokenId,
                String.valueOf(LOST_ANSWER_WINDOW.toSeconds())));
    }

    @Override
    public void revoke(String sessionId) {
        redis.delete(key(sessionId));
    }

    @Override
    public void revokeAll(UUID userId) {
        redis.execute(REVOKE_ALL, List.of(userKey(userId)), KEY_PREFIX);
    }

    private static String userKey(UUID userId) {
        return USER_PREFIX + userId;
    }

    private static String key(String sessionId) {
        return KEY_PREFIX + sessionId;
    }
}
