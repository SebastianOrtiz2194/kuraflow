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
public class RedisPasswordResetStore implements PasswordResetStore {

    static final String TOKEN_PREFIX = "auth:password-reset:token:";
    static final String CURRENT_PREFIX = "auth:password-reset:current:";
    static final String COOLDOWN_PREFIX = "auth:password-reset:cooldown:";

    private static final RedisScript<Long> ISSUE = new DefaultRedisScript<>("""
            if not redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[4]) then
              return 0
            end
            local previous = redis.call('GET', KEYS[2])
            if previous then
              redis.call('DEL', ARGV[5] .. previous)
            end
            redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[3])
            redis.call('SET', KEYS[3], ARGV[1], 'EX', ARGV[3])
            return 1
            """, Long.class);

    private final StringRedisTemplate redis;

    @Override
    public boolean issue(UUID userId, String tokenHash, Duration ttl, Duration cooldown) {
        Long issued = redis.execute(ISSUE,
                List.of(COOLDOWN_PREFIX + userId, CURRENT_PREFIX + userId, TOKEN_PREFIX + tokenHash),
                userId.toString(), tokenHash, String.valueOf(ttl.toSeconds()), String.valueOf(cooldown.toSeconds()),
                TOKEN_PREFIX);
        return issued != null && issued == 1L;
    }

    @Override
    public Optional<UUID> consume(String tokenHash) {
        return Optional.ofNullable(redis.opsForValue().getAndDelete(TOKEN_PREFIX + tokenHash)).map(UUID::fromString);
    }
}
