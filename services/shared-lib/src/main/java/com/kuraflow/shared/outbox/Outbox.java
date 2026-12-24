package com.kuraflow.shared.outbox;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.ObjectMapper;

/**
 * Messages that must not get lost. They are saved in the same transaction as the change that they tell about, so both
 * happen or none does. {@link OutboxRelay} sends them to Kafka and keeps trying until Kafka has them.
 * A message can arrive twice, so whoever reads it has to recognise it.
 */
public class Outbox {

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;
    private final OutboxRelay relay;
    private final String insert;

    public Outbox(JdbcTemplate jdbc, ObjectMapper objectMapper, OutboxRelay relay, OutboxProperties properties) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
        this.relay = relay;
        this.insert = "INSERT INTO " + properties.table() + " (topic, message_key, type, payload) VALUES (?, ?, ?, ?)";
    }

    /** @param type the name that readers know this kind of message by */
    @Transactional(propagation = Propagation.MANDATORY)
    public void add(String topic, String key, String type, Object message) {
        jdbc.update(insert, topic, key, type, objectMapper.writeValueAsString(message));
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                relay.wake();
            }
        });
    }
}
