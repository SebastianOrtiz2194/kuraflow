package com.kuraflow.shared.outbox;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.SmartLifecycle;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaOperations;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/** Sends the saved messages: at once after a change, and every few seconds what is left from before. */
public class OutboxRelay implements SmartLifecycle {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final int BATCH = 100;
    private static final int SECONDS_BETWEEN_TRIES = 5;
    private static final int SECONDS_FOR_KAFKA = 10;

    private record Message(long id, String topic, String key, String type, String payload) {}

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;
    private final KafkaOperations<String, String> kafka;
    private final String takeBatch;
    private volatile ScheduledExecutorService worker;

    public OutboxRelay(JdbcTemplate jdbc, TransactionTemplate transaction, KafkaOperations<String, String> kafka, OutboxProperties properties) {
        this.jdbc = jdbc;
        this.transaction = transaction;
        this.kafka = kafka;
        // Two copies of a service can run this at once: each one takes messages that the other doesn't have.
        this.takeBatch = """
                DELETE FROM %1$s WHERE id IN (SELECT id FROM %1$s ORDER BY id LIMIT %2$d FOR UPDATE SKIP LOCKED)
                RETURNING id, topic, message_key, type, payload
                """.formatted(properties.table(), BATCH);
    }

    void wake() {
        ScheduledExecutorService current = worker;
        if (current != null && !current.isShutdown()) {
            current.execute(this::sendAll);
        }
    }

    void sendAll() {
        try {
            while (sendBatch() == BATCH) {
                log.debug("Sent a full batch, looking for more");
            }
        } catch (Exception e) {
            log.warn("Some messages wait for the next try: {}", e.getMessage());
        }
    }

    /** The messages are only gone from the table when Kafka has all of them. */
    private int sendBatch() {
        Integer sent = transaction.execute(status -> {
            List<Message> messages = jdbc.query(takeBatch, (row, i) -> new Message(
                    row.getLong("id"), row.getString("topic"), row.getString("message_key"), row.getString("type"), row.getString("payload")));
            CompletableFuture<?>[] answers = messages.stream()
                    .sorted(Comparator.comparingLong(Message::id))
                    .map(this::send)
                    .toArray(CompletableFuture[]::new);
            CompletableFuture.allOf(answers).orTimeout(SECONDS_FOR_KAFKA, TimeUnit.SECONDS).join();
            return messages.size();
        });
        return sent == null ? 0 : sent;
    }

    private CompletableFuture<?> send(Message message) {
        ProducerRecord<String, String> toSend = new ProducerRecord<>(message.topic(), message.key(), message.payload());
        toSend.headers().add("__TypeId__", message.type().getBytes(StandardCharsets.UTF_8));
        return kafka.send(toSend);
    }

    @Override
    public void start() {
        worker = Executors.newSingleThreadScheduledExecutor(Thread.ofPlatform().name("outbox").daemon().factory());
        worker.scheduleWithFixedDelay(this::sendAll, 1, SECONDS_BETWEEN_TRIES, TimeUnit.SECONDS);
    }

    @Override
    public void stop() {
        worker.shutdown();
    }

    @Override
    public boolean isRunning() {
        return worker != null && !worker.isShutdown();
    }
}
