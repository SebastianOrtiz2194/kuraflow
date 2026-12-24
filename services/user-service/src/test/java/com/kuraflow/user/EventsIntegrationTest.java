package com.kuraflow.user;

import com.kuraflow.shared.event.BadgeEarnedEvent;
import com.kuraflow.shared.event.UserRegisteredEvent;
import com.kuraflow.user.dto.NotificationResponse;
import com.kuraflow.user.repository.UserRepository;
import com.kuraflow.user.service.NotificationService;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.serialization.StringSerializer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.kafka.support.serializer.JsonSerializer;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.KafkaContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

/** The messages of auth-service and gamification-service become a profile and a notification. */
@SpringBootTest(properties = "jwt.secret=test-secret-that-is-at-least-32-bytes-long")
@Testcontainers(disabledWithoutDocker = true)
class EventsIntegrationTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");
    @Container
    @SuppressWarnings("resource")
    static final KafkaContainer KAFKA = new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.5.3"));

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.kafka.bootstrap-servers", KAFKA::getBootstrapServers);
    }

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

        BadgeEarnedEvent badge = BadgeEarnedEvent.builder().userId(userId).badgeCode("FIRST_LESSON").badgeName("Getting Started")
                .badgeDescription("Complete your first lesson").timestamp(System.currentTimeMillis()).build();
        send("badge.earned", badge);
        send("badge.earned", badge);
        send("badge.earned", badge.toBuilder().badgeCode("PERFECT_SCORE").badgeName("Perfect 10").build());

        await().atMost(Duration.ofSeconds(40)).untilAsserted(() -> assertThat(notificationService.latest(userId))
                .extracting(NotificationResponse::title).containsExactlyInAnyOrder("New badge: Getting Started", "New badge: Perfect 10"));
    }

    private static void send(String topic, Object event) {
        JsonSerializer<Object> json = new JsonSerializer<>();
        try (KafkaProducer<String, Object> producer = new KafkaProducer<>(
                Map.of("bootstrap.servers", KAFKA.getBootstrapServers()), new StringSerializer(), json)) {
            producer.send(new ProducerRecord<>(topic, "key", event));
        }
    }
}
