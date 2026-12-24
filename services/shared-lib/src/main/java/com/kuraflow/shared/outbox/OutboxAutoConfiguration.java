package com.kuraflow.shared.outbox;

import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.kafka.autoconfigure.KafkaAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;

/** Only for services that name their table. */
@AutoConfiguration(after = KafkaAutoConfiguration.class)
@ConditionalOnProperty("kuraflow.outbox.table")
@EnableConfigurationProperties(OutboxProperties.class)
public class OutboxAutoConfiguration {

    /** The payload is JSON already, so it goes out as plain text. */
    @Bean
    OutboxRelay outboxRelay(JdbcTemplate jdbc, PlatformTransactionManager transactions, ProducerFactory<?, ?> producerFactory, OutboxProperties properties) {
        @SuppressWarnings("unchecked")
        ProducerFactory<String, String> producers = (ProducerFactory<String, String>) producerFactory;
        KafkaTemplate<String, String> text = new KafkaTemplate<>(producers, Map.of(
                ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class,
                ProducerConfig.ACKS_CONFIG, "all"));
        return new OutboxRelay(jdbc, new TransactionTemplate(transactions), text, properties);
    }

    @Bean
    Outbox outbox(JdbcTemplate jdbc, ObjectMapper objectMapper, OutboxRelay relay, OutboxProperties properties) {
        return new Outbox(jdbc, objectMapper, relay, properties);
    }
}
