package com.kuraflow.gamification.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.UUID;

@Slf4j
@Service
public class UserServiceClient {

    private final RestClient userService;

    public UserServiceClient(RestClient.Builder builder, @Value("${app.user-service.base-url}") String baseUrl) {
        this.userService = builder.baseUrl(baseUrl).build();
    }

    /** Without an answer the leaderboard of friends has only you. */
    public List<UUID> getFollowingIds(UUID userId) {
        try {
            List<UUID> ids = userService.get().uri("/api/system/users/{id}/following", userId)
                    .retrieve().body(new ParameterizedTypeReference<>() {});
            return ids == null ? List.of() : ids;
        } catch (RestClientException e) {
            log.warn("The people that user {} follows did not load: {}", userId, e.getMessage());
            return List.of();
        }
    }
}
