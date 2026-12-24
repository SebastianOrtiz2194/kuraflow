package com.kuraflow.gamification.consumer;

import com.kuraflow.gamification.service.PeopleService;
import com.kuraflow.gamification.service.StudyEventHandler;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.events.ProfileChangedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

/** One listener for all the topics, because each one more keeps its own connection and threads. */
@Service
@RequiredArgsConstructor
@KafkaListener(topics = {
        "${app.kafka.topics.lesson-completed}", "${app.kafka.topics.review-completed}",
        "${app.kafka.topics.practice-completed}", "${app.kafka.topics.profile-changed}"})
public class KafkaEventConsumer {

    private final StudyEventHandler studyEvents;
    private final PeopleService people;

    @KafkaHandler
    public void handle(LessonCompletedEvent event) {
        studyEvents.lessonCompleted(event);
    }

    @KafkaHandler
    public void handle(ReviewCompletedEvent event) {
        studyEvents.reviewCompleted(event);
    }

    @KafkaHandler
    public void handle(PracticeCompletedEvent event) {
        studyEvents.practiceCompleted(event);
    }

    @KafkaHandler
    public void handle(ProfileChangedEvent event) {
        people.store(event);
    }
}
