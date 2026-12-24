package com.kuraflow.auth.service;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenStore {

    void create(UUID userId, String sessionId, String tokenId, Duration ttl);

    /**
     * Returns the token to send: the next one, or the current one again when the token before it comes back at once,
     * because the browser may have lost the answer. Any other token closes the session, and nothing is returned.
     */
    Optional<String> rotateOrRevokeSession(UUID userId, String sessionId, String tokenId, String nextTokenId, Duration ttl);

    void revoke(String sessionId);

    void revokeAll(UUID userId);
}
