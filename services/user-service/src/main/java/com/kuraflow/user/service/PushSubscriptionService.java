package com.kuraflow.user.service;

import com.kuraflow.user.dto.PushSubscriptionRequest;
import com.kuraflow.user.entity.PushSubscription;
import com.kuraflow.user.repository.PushSubscriptionRepository;
import com.kuraflow.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PushSubscriptionService {

    private final PushSubscriptionRepository pushSubscriptionRepository;
    private final UserRepository userRepository;

    /** A browser sends notifications to one person: the last one who turned them on. */
    @Transactional
    public void subscribe(UUID userId, PushSubscriptionRequest request) {
        pushSubscriptionRepository.deleteByEndpointAndUserIdNot(request.getEndpoint(), userId);

        PushSubscription subscription = pushSubscriptionRepository.findByUserIdAndEndpoint(userId, request.getEndpoint())
                .orElseGet(() -> {
                    PushSubscription created = new PushSubscription();
                    created.setUser(userRepository.getReferenceById(userId));
                    created.setEndpoint(request.getEndpoint());
                    return created;
                });
        subscription.setP256dh(request.getP256dh());
        subscription.setAuth(request.getAuth());
        pushSubscriptionRepository.save(subscription);
    }

    @Transactional
    public void unsubscribe(UUID userId, String endpoint) {
        pushSubscriptionRepository.deleteByUserIdAndEndpoint(userId, endpoint);
    }
}
