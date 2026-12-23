package com.kuraflow.auth.service;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

public interface PasswordResetStore {

    /** Cancels the user's previous token. Returns false, and changes nothing, while the cooldown lasts. */
    boolean issue(UUID userId, String tokenHash, Duration ttl, Duration cooldown);

    /** Returns the owner of the token and removes it, so it works only once. */
    Optional<UUID> consume(String tokenHash);
}
