package com.kuraflow.gamification.consumer;

import com.kuraflow.gamification.service.PeopleService;
import com.kuraflow.gamification.service.StudyEventHandler;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.events.ProfileChangedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.AliasFor;
import org.springframework.kafka.annotation.BackOff;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.kafka.retrytopic.DltStrategy;
import org.springframework.kafka.retrytopic.TopicSuffixingStrategy;
import org.springframework.stereotype.Service;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;

/** Tries a message four times, and then puts it aside. */
@Service
@RequiredArgsConstructor
public class KafkaEventConsumer {

    private final StudyEventHandler studyEvents;
    private final PeopleService people;

    @PatientListener("${app.kafka.topics.lesson-completed}")
    public void handleLessonCompleted(LessonCompletedEvent event) {
        studyEvents.lessonCompleted(event);
    }

    @PatientListener("${app.kafka.topics.review-completed}")
    public void handleReviewCompleted(ReviewCompletedEvent event) {
        studyEvents.reviewCompleted(event);
    }

    @PatientListener("${app.kafka.topics.practice-completed}")
    public void handlePracticeCompleted(PracticeCompletedEvent event) {
        studyEvents.practiceCompleted(event);
    }

    @PatientListener("${app.kafka.topics.profile-changed}")
    public void handleProfileChanged(ProfileChangedEvent event) {
        people.store(event);
    }

    @Retention(RetentionPolicy.RUNTIME)
    @RetryableTopic(
            attempts = "4",
            backOff = @BackOff(delay = 1000, multiplier = 2.0),
            topicSuffixingStrategy = TopicSuffixingStrategy.SUFFIX_WITH_INDEX_VALUE,
            dltStrategy = DltStrategy.FAIL_ON_ERROR)
    @KafkaListener(groupId = "gamification-group")
    @interface PatientListener {
        @AliasFor(annotation = KafkaListener.class, attribute = "topics")
        String[] value();
    }
}
