package com.kuraflow.auth.service;

import com.kuraflow.shared.event.UserRegisteredEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserRegisteredPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.kafka.topics.user-registered:user.registered}")
    private String userRegisteredTopic;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishCommittedAccount(UserRegisteredEvent event) {
        try {
            kafkaTemplate.send(userRegisteredTopic, event.getUserId().toString(), event);
            log.info("Published UserRegisteredEvent for user: {}", event.getUserId());
        } catch (Exception e) {
            log.error("Failed to publish UserRegisteredEvent for user: {}", event.getUserId(), e);
        }
    }
}
