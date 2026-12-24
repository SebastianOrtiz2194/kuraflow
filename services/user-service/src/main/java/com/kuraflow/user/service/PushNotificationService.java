package com.kuraflow.user.service;

import tools.jackson.databind.ObjectMapper;
import com.kuraflow.user.entity.PushSubscription;
import com.kuraflow.user.repository.PushSubscriptionRepository;
import lombok.extern.slf4j.Slf4j;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import org.apache.http.HttpResponse;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.GeneralSecurityException;
import java.security.Security;
import java.util.UUID;

/** Messages that the browser shows, also when the app is closed. */
@Slf4j
@Service
public class PushNotificationService {

    /** @param url the page that a click opens */
    public record PushMessage(String title, String body, String url) {}

    private final PushSubscriptionRepository repository;
    private final ObjectMapper objectMapper;
    private final PushService pushService;

    @Autowired
    public PushNotificationService(PushSubscriptionRepository repository, ObjectMapper objectMapper,
                                   @Value("${vapid.public.key}") String publicKey,
                                   @Value("${vapid.private.key}") String privateKey,
                                   @Value("${vapid.subject}") String subject) {
        this(repository, objectMapper, createPushService(publicKey, privateKey, subject));
    }

    PushNotificationService(PushSubscriptionRepository repository, ObjectMapper objectMapper, PushService pushService) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.pushService = pushService;
    }

    private static PushService createPushService(String publicKey, String privateKey, String subject) {
        if (publicKey.isBlank() || privateKey.isBlank()) {
            log.info("Browser notifications are off: there are no VAPID keys");
            return null;
        }
        if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
            Security.addProvider(new BouncyCastleProvider());
        }
        try {
            return new PushService(publicKey, privateKey, subject);
        } catch (GeneralSecurityException | RuntimeException e) {
            log.error("Browser notifications are off: the VAPID keys are not valid", e);
            return null;
        }
    }

    public void send(UUID userId, PushMessage message) {
        if (pushService == null) {
            return;
        }
        String payload = objectMapper.writeValueAsString(message);
        for (PushSubscription subscription : repository.findByUserId(userId)) {
            sendTo(subscription, payload);
        }
    }

    /** The push service of the browser says 404 or 410 when nobody listens there any more. */
    private void sendTo(PushSubscription subscription, String payload) {
        try {
            HttpResponse response = pushService.send(new Notification(
                    subscription.getEndpoint(), subscription.getP256dh(), subscription.getAuth(), payload));
            int status = response.getStatusLine().getStatusCode();
            if (status == 404 || status == 410) {
                repository.delete(subscription);
            } else if (status >= 400) {
                log.warn("A push service refused a notification with status {}", status);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.warn("A notification could not be sent", e);
        }
    }
}
