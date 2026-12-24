package com.kuraflow.user.service;

import tools.jackson.databind.ObjectMapper;
import com.kuraflow.user.entity.PushSubscription;
import com.kuraflow.user.repository.PushSubscriptionRepository;
import com.kuraflow.user.service.PushNotificationService.PushMessage;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import nl.martijndwars.webpush.Utils;
import org.apache.http.HttpVersion;
import org.apache.http.message.BasicHttpResponse;
import org.bouncycastle.jce.interfaces.ECPrivateKey;
import org.bouncycastle.jce.interfaces.ECPublicKey;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Security;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class PushNotificationServiceTest {

    /** The example keys of RFC 8291. */
    private static final String P256DH = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";
    private static final PushMessage MESSAGE = new PushMessage("New badge: Week One", "Maintain a 7-day streak", "/profile");

    private final UUID userId = UUID.randomUUID();
    private final PushSubscriptionRepository repository = mock(PushSubscriptionRepository.class);
    private final PushService browsers = mock(PushService.class);
    private final PushNotificationService service = new PushNotificationService(repository, new ObjectMapper(), browsers);

    @BeforeAll
    static void addCrypto() {
        Security.addProvider(new BouncyCastleProvider());
    }

    @Test
    @DisplayName("Keys that are not valid turn the notifications off, and the service still starts")
    void startsWithoutValidKeys() {
        PushNotificationService off = new PushNotificationService(repository, new ObjectMapper(), "your_public_key", "your_private_key", "mailto:a@example.com");

        assertThatCode(() -> off.send(userId, MESSAGE)).doesNotThrowAnyException();
        verifyNoInteractions(repository);
    }

    @Test
    @DisplayName("With real keys, the push service gets an encrypted message with our signature")
    void encryptsTheMessage() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC", BouncyCastleProvider.PROVIDER_NAME);
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair keys = generator.generateKeyPair();
        Base64.Encoder base64 = Base64.getUrlEncoder().withoutPadding();
        PushNotificationService real = new PushNotificationService(repository, new ObjectMapper(),
                base64.encodeToString(Utils.encode((ECPublicKey) keys.getPublic())),
                base64.encodeToString(Utils.encode((ECPrivateKey) keys.getPrivate())), "mailto:a@example.com");
        AtomicReference<String> signature = new AtomicReference<>();
        AtomicReference<byte[]> body = new AtomicReference<>();
        HttpServer browser = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        browser.createContext("/", exchange -> {
            signature.set(exchange.getRequestHeaders().getFirst("Authorization"));
            body.set(exchange.getRequestBody().readAllBytes());
            exchange.sendResponseHeaders(201, -1);
            exchange.close();
        });
        browser.start();
        try {
            PushSubscription subscription = subscription("phone");
            subscription.setEndpoint("http://localhost:" + browser.getAddress().getPort() + "/phone");
            when(repository.findByUserId(userId)).thenReturn(List.of(subscription));

            real.send(userId, MESSAGE);
        } finally {
            browser.stop(0);
        }

        assertThat(signature.get()).isNotBlank();
        assertThat(new String(body.get(), StandardCharsets.ISO_8859_1)).isNotEmpty().doesNotContain("Week One");
    }

    @Test
    @DisplayName("Sends the message to every browser of the learner")
    void sendsToEveryBrowser() throws Exception {
        when(repository.findByUserId(userId)).thenReturn(List.of(subscription("phone"), subscription("laptop")));
        when(browsers.send(any(Notification.class))).thenReturn(status(201));

        service.send(userId, MESSAGE);

        ArgumentCaptor<Notification> sent = ArgumentCaptor.forClass(Notification.class);
        verify(browsers, times(2)).send(sent.capture());
        assertThat(new String(sent.getValue().getPayload(), StandardCharsets.UTF_8))
                .isEqualTo("{\"title\":\"New badge: Week One\",\"body\":\"Maintain a 7-day streak\",\"url\":\"/profile\"}");
        verify(repository, never()).delete(any());
    }

    @Test
    @DisplayName("Forgets a browser that does not listen any more, and still tells the others")
    void forgetsOldBrowsers() throws Exception {
        PushSubscription gone = subscription("gone");
        PushSubscription laptop = subscription("laptop");
        when(repository.findByUserId(userId)).thenReturn(List.of(gone, laptop));
        when(browsers.send(any(Notification.class))).thenReturn(status(410), status(201));

        service.send(userId, MESSAGE);

        verify(repository).delete(gone);
        verify(repository, never()).delete(laptop);
    }

    @Test
    @DisplayName("A push service that is down keeps the subscription, and stops nobody else")
    void survivesAnError() throws Exception {
        when(repository.findByUserId(userId)).thenReturn(List.of(subscription("phone"), subscription("laptop")));
        when(browsers.send(any(Notification.class))).thenThrow(new IOException("down")).thenReturn(status(503));

        service.send(userId, MESSAGE);

        verify(browsers, times(2)).send(any(Notification.class));
        verify(repository, never()).delete(any());
    }

    @Test
    @DisplayName("Without keys the service starts and sends nothing")
    void worksWithoutKeys() {
        assertThatCode(() -> new PushNotificationService(repository, new ObjectMapper(), "", "", "mailto:me@example.com").send(userId, MESSAGE))
                .doesNotThrowAnyException();
    }

    private static PushSubscription subscription(String name) {
        PushSubscription subscription = new PushSubscription();
        subscription.setEndpoint("https://updates.push.services.mozilla.com/" + name);
        subscription.setP256dh(P256DH);
        subscription.setAuth(AUTH);
        return subscription;
    }

    private static BasicHttpResponse status(int code) {
        return new BasicHttpResponse(HttpVersion.HTTP_1_1, code, "");
    }
}
