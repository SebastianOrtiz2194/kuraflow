package com.kuraflow.user;

import com.kuraflow.shared.event.BadgeEarnedEvent;
import com.kuraflow.shared.event.UserRegisteredEvent;
import com.kuraflow.testsupport.ApiDescription;
import com.kuraflow.user.dto.NotificationResponse;
import com.kuraflow.user.entity.User;
import com.kuraflow.user.repository.UserRepository;
import com.kuraflow.user.service.NotificationService;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.serialization.StringSerializer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

/** The messages of auth-service and gamification-service become a profile and a notification. */
@AutoConfigureMockMvc
@SpringBootTest(properties = "jwt.secret=test-secret-that-is-at-least-32-bytes-long")
@Testcontainers(disabledWithoutDocker = true)
class EventsIntegrationTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");
    @Container
    @SuppressWarnings("resource")
    static final ConfluentKafkaContainer KAFKA = new ConfluentKafkaContainer("confluentinc/cp-kafka:8.1.1");

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.kafka.bootstrap-servers", KAFKA::getBootstrapServers);
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private NotificationService notificationService;

    @Test
    @DisplayName("Signing up creates the profile, and a badge is told once although its message comes twice")
    void messagesBecomeAccountData() {
        UUID userId = UUID.randomUUID();
        send("user.registered", UserRegisteredEvent.builder().userId(userId).email("hana@kuraflow.dev").displayName("Hana")
                .authProvider("local").timestamp(Instant.now()).build());
        await().atMost(Duration.ofSeconds(40)).until(() -> userRepository.existsById(userId));
        assertThat(userRepository.findById(userId)).get().extracting(User::getDisplayName).isEqualTo("Hana");

        BadgeEarnedEvent badge = BadgeEarnedEvent.builder().userId(userId).badgeCode("FIRST_LESSON").badgeName("Getting Started")
                .badgeDescription("Complete your first lesson").timestamp(System.currentTimeMillis()).build();
        send("badge.earned", badge);
        send("badge.earned", badge);
        send("badge.earned", badge.toBuilder().badgeCode("PERFECT_SCORE").badgeName("Perfect 10").build());

        await().atMost(Duration.ofSeconds(40)).untilAsserted(() -> assertThat(notificationService.latest(userId))
                .extracting(NotificationResponse::title).containsExactlyInAnyOrder("New badge: Getting Started", "New badge: Perfect 10"));

        Instant evening = Instant.now();
        assertThat(userRepository.markReminded(userId, evening)).isEqualTo(1);
        assertThat(userRepository.markReminded(userId, evening)).isZero();
        assertThat(userRepository.markReminded(userId, evening.plus(Duration.ofDays(1)))).isEqualTo(1);
    }

    @Test
    @DisplayName("The web app knows this version of the API")
    void apiDescriptionIsUpToDate() throws Exception {
        ApiDescription.isUpToDate(mvc, "user");
    }

    private static void send(String topic, Object event) {
        JacksonJsonSerializer<Object> json = new JacksonJsonSerializer<>();
        try (KafkaProducer<String, Object> producer = new KafkaProducer<>(
                Map.of("bootstrap.servers", KAFKA.getBootstrapServers()), new StringSerializer(), json)) {
            producer.send(new ProducerRecord<>(topic, "key", event));
        }
    }
}
