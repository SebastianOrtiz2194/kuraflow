package com.kuraflow.auth.service;

import java.time.Duration;

public interface RefreshTokenStore {

    void create(String sessionId, String tokenId, Duration ttl);

    boolean rotateOrRevokeSession(String sessionId, String currentTokenId, String nextTokenId, Duration ttl);

    void revoke(String sessionId);
}
