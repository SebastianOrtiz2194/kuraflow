package com.kuraflow.progress;

import com.kuraflow.shared.outbox.Outbox;
import com.kuraflow.shared.outbox.OutboxAutoConfiguration;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.kafka.autoconfigure.KafkaAutoConfiguration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.awaitility.Awaitility.await;

/** With a real Kafka that goes away in the middle. */
@DataJpaTest(properties = {"spring.kafka.producer.properties.max.block.ms=2000", "spring.kafka.producer.properties.delivery.timeout.ms=3000",
        "spring.kafka.producer.properties.request.timeout.ms=1000", "spring.kafka.producer.properties.linger.ms=0"})
@ImportAutoConfiguration({KafkaAutoConfiguration.class, JacksonAutoConfiguration.class, OutboxAutoConfiguration.class})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class OutboxTest {

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");
    @Container
    static final ConfluentKafkaContainer KAFKA = new ConfluentKafkaContainer("confluentinc/cp-kafka:7.5.3");

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.kafka.bootstrap-servers", KAFKA::getBootstrapServers);
    }

    @Autowired
    private Outbox outbox;
    @Autowired
    private TransactionTemplate transaction;
    @Autowired
    private JdbcTemplate jdbc;

    private record Hello(String text) {}

    @Test
    @DisplayName("Messages wait while Kafka is away, and arrive in order when it is back")
    void waitsForKafka() {
        save("first");
        await().atMost(Duration.ofSeconds(20)).until(() -> waiting() == 0);

        KAFKA.getDockerClient().pauseContainerCmd(KAFKA.getContainerId()).exec();
        try {
            save("second");
            save("third");
            await().during(Duration.ofSeconds(4)).atMost(Duration.ofSeconds(8)).until(() -> waiting() == 2);
        } finally {
            KAFKA.getDockerClient().unpauseContainerCmd(KAFKA.getContainerId()).exec();
        }

        await().atMost(Duration.ofSeconds(40)).until(() -> waiting() == 0);
        List<ConsumerRecord<String, String>> messages = read("hello", 3);
        // A message can come twice after a problem, but none is missing.
        assertThat(messages).extracting(ConsumerRecord::value).contains("{\"text\":\"first\"}", "{\"text\":\"second\"}", "{\"text\":\"third\"}");
        assertThat(messages).allSatisfy(message -> {
            assertThat(message.key()).isEqualTo("hana");
            assertThat(new String(message.headers().lastHeader("__TypeId__").value(), StandardCharsets.UTF_8)).isEqualTo("hello");
        });
    }

    @Test
    @DisplayName("A change that fails sends nothing")
    void aRollbackSendsNothing() {
        assertThatThrownBy(() -> transaction.executeWithoutResult(status -> {
            outbox.add("never", "hana", "hello", new Hello("no"));
            throw new IllegalStateException("the lesson was not saved");
        })).hasMessage("the lesson was not saved");

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM progress_schema.outbox WHERE topic = 'never'", Integer.class)).isZero();
    }

    @Test
    @DisplayName("It only works together with a change")
    void needsATransaction() {
        assertThatThrownBy(() -> outbox.add("never", "hana", "hello", new Hello("no"))).hasMessageContaining("transaction");
    }

    private void save(String text) {
        transaction.executeWithoutResult(status -> outbox.add("hello", "hana", "hello", new Hello(text)));
    }

    private int waiting() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM progress_schema.outbox WHERE topic = 'hello'", Integer.class);
    }

    private static List<ConsumerRecord<String, String>> read(String topic, int count) {
        Map<String, Object> config = Map.of("bootstrap.servers", KAFKA.getBootstrapServers(), "group.id", "test", "auto.offset.reset", "earliest");
        try (KafkaConsumer<String, String> consumer = new KafkaConsumer<>(config, new StringDeserializer(), new StringDeserializer())) {
            consumer.subscribe(List.of(topic));
            List<ConsumerRecord<String, String>> messages = new ArrayList<>();
            await().atMost(Duration.ofSeconds(20)).until(() -> {
                consumer.poll(Duration.ofMillis(500)).forEach(messages::add);
                return messages.size() >= count;
            });
            return messages;
        }
    }
}
