package com.kuraflow.progress.service;

import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import com.kuraflow.shared.outbox.Outbox;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Tells the other services what a learner did. Call it inside the transaction that saves it. */
@Service
@RequiredArgsConstructor
public class StudyEvents {

    private final Outbox outbox;

    @Value("${app.kafka.topics.lesson-completed}")
    private String lessonCompletedTopic;

    @Value("${app.kafka.topics.review-completed}")
    private String reviewCompletedTopic;

    @Value("${app.kafka.topics.practice-completed}")
    private String practiceCompletedTopic;

    public void lessonCompleted(LessonCompletedEvent event) {
        outbox.add(lessonCompletedTopic, event.getUserId().toString(), "lessonCompleted", event);
    }

    public void reviewCompleted(ReviewCompletedEvent event) {
        outbox.add(reviewCompletedTopic, event.getUserId().toString(), "reviewCompleted", event);
    }

    public void practiceCompleted(PracticeCompletedEvent event) {
        outbox.add(practiceCompletedTopic, event.getUserId().toString(), "practiceCompleted", event);
    }
}
