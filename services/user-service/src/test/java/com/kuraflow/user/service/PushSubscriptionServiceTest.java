package com.kuraflow.user.service;

import com.kuraflow.user.dto.PushSubscriptionRequest;
import com.kuraflow.user.entity.PushSubscription;
import com.kuraflow.user.entity.User;
import com.kuraflow.user.repository.PushSubscriptionRepository;
import com.kuraflow.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@Import(PushSubscriptionService.class)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class PushSubscriptionServiceTest {

    private static final String LIBRARY_COMPUTER = "https://push.example.com/library";

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private PushSubscriptionService pushSubscriptionService;
    @Autowired
    private PushSubscriptionRepository pushSubscriptionRepository;
    @Autowired
    private UserRepository userRepository;

    private UUID hana;
    private UUID ken;

    @BeforeEach
    void createUsers() {
        hana = createUser("hana@kuraflow.com");
        ken = createUser("ken@kuraflow.com");
    }

    @Test
    @DisplayName("A shared browser only notifies the last person who turned notifications on")
    void sharedBrowserHasOneOwner() {
        pushSubscriptionService.subscribe(hana, request(LIBRARY_COMPUTER, "key-1"));
        pushSubscriptionService.subscribe(hana, request("https://push.example.com/phone", "key-2"));

        pushSubscriptionService.subscribe(ken, request(LIBRARY_COMPUTER, "key-3"));

        assertThat(endpoints(hana)).containsExactly("https://push.example.com/phone");
        assertThat(endpoints(ken)).containsExactly(LIBRARY_COMPUTER);
    }

    @Test
    @DisplayName("Subscribing again updates the keys")
    void subscribingAgainUpdatesTheKeys() {
        pushSubscriptionService.subscribe(hana, request(LIBRARY_COMPUTER, "old"));
        pushSubscriptionService.subscribe(hana, request(LIBRARY_COMPUTER, "new"));

        assertThat(pushSubscriptionRepository.findByUserId(hana)).singleElement()
                .extracting(PushSubscription::getP256dh).isEqualTo("new");
    }

    @Test
    @DisplayName("Unsubscribing only stops this browser for this person")
    void unsubscribe() {
        pushSubscriptionService.subscribe(hana, request(LIBRARY_COMPUTER, "key"));

        pushSubscriptionService.unsubscribe(ken, LIBRARY_COMPUTER);
        assertThat(endpoints(hana)).containsExactly(LIBRARY_COMPUTER);

        pushSubscriptionService.unsubscribe(hana, LIBRARY_COMPUTER);
        assertThat(endpoints(hana)).isEmpty();
    }

    private Iterable<String> endpoints(UUID userId) {
        return pushSubscriptionRepository.findByUserId(userId).stream().map(PushSubscription::getEndpoint).toList();
    }

    private UUID createUser(String email) {
        return userRepository.saveAndFlush(User.builder().id(UUID.randomUUID()).email(email).displayName("Learner").build()).getId();
    }

    private static PushSubscriptionRequest request(String endpoint, String key) {
        PushSubscriptionRequest request = new PushSubscriptionRequest();
        request.setEndpoint(endpoint);
        request.setP256dh(key);
        request.setAuth("auth");
        return request;
    }
}
