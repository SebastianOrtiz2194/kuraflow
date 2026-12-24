package com.kuraflow.shared.kafka;

import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.kafka.autoconfigure.KafkaAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.kafka.core.KafkaOperations;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.ExponentialBackOffWithMaxRetries;

import java.util.LinkedHashMap;
import java.util.Map;

/** For services that read messages: three more tries after 1, 2 and 4 seconds, and then the message goes to a topic of its own. */
@AutoConfiguration(before = KafkaAutoConfiguration.class)
@ConditionalOnProperty("spring.kafka.consumer.group-id")
public class EventListenerAutoConfiguration {

    public static final String SET_ASIDE = "-dlt";

    @Bean
    DefaultErrorHandler retryThenSetAside(ProducerFactory<Object, Object> producers) {
        // A message that nobody could read is still bytes, and goes out as it came in.
        Map<Class<?>, KafkaOperations<?, ?>> senders = new LinkedHashMap<>();
        senders.put(byte[].class, new KafkaTemplate<>(producers, Map.of(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, ByteArraySerializer.class)));
        senders.put(Object.class, new KafkaTemplate<>(producers));

        ExponentialBackOffWithMaxRetries wait = new ExponentialBackOffWithMaxRetries(3);
        wait.setInitialInterval(1_000);
        wait.setMultiplier(2);
        return new DefaultErrorHandler(new DeadLetterPublishingRecoverer(senders,
                (message, error) -> new TopicPartition(message.topic() + SET_ASIDE, -1)), wait);
    }
}
