package com.kuraflow.auth.service;

import java.time.Duration;
import java.util.UUID;

public interface RefreshTokenStore {

    void create(UUID userId, String sessionId, String tokenId, Duration ttl);

    boolean rotateOrRevokeSession(UUID userId, String sessionId, String currentTokenId, String nextTokenId, Duration ttl);

    void revoke(String sessionId);

    void revokeAll(UUID userId);
}
