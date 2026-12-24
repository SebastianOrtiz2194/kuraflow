package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.LessonCatalog;
import com.kuraflow.progress.client.LessonCatalog.LessonPlace;
import com.kuraflow.progress.dto.LessonCompletionResponse;
import com.kuraflow.progress.dto.SaveProgressRequest;
import com.kuraflow.progress.entity.UserProgress;
import com.kuraflow.progress.exception.LessonNotFoundException;
import com.kuraflow.progress.repository.UserProgressRepository;
import com.kuraflow.progress.service.KafkaEventPublisher;
import com.kuraflow.shared.events.LessonCompletedEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProgressServiceImplTest {

    private static final int XP_REWARD = 15;

    private final UUID userId = UUID.randomUUID();
    private final UUID lessonId = UUID.randomUUID();
    private final UUID sameModule = UUID.randomUUID();
    private final UUID sameLevel = UUID.randomUUID();

    @Mock
    private UserProgressRepository userProgressRepository;
    @Mock
    private LessonCatalog lessonCatalog;
    @Mock
    private KafkaEventPublisher kafkaEventPublisher;

    private ProgressServiceImpl progressService;

    @BeforeEach
    void setUp() {
        progressService = new ProgressServiceImpl(userProgressRepository, lessonCatalog, kafkaEventPublisher,
                new TransactionTemplate(mock(PlatformTransactionManager.class)));
    }

    @Test
    @DisplayName("First completion: awards the lesson's own XP reward, whatever the score")
    void firstCompletionAwardsTheLessonReward() {
        givenLesson(Optional.empty());

        LessonCompletionResponse response = complete(40);

        assertThat(response).isEqualTo(new LessonCompletionResponse(lessonId, BigDecimal.valueOf(40), 1, XP_REWARD));
        LessonCompletedEvent event = publishedEvent();
        assertThat(event.getXpAwarded()).isEqualTo(XP_REWARD);
        assertThat(event.isFirstCompletion()).isTrue();
        assertThat(event.isFirstPerfectScore()).isFalse();
    }

    @Test
    @DisplayName("Repeating a lesson: awards nothing and keeps the best score")
    void repeatAwardsNothing() {
        givenLesson(Optional.of(completedWith(100)));

        LessonCompletionResponse response = complete(50);

        assertThat(response).isEqualTo(new LessonCompletionResponse(lessonId, BigDecimal.valueOf(100), 2, 0));
        LessonCompletedEvent event = publishedEvent();
        assertThat(event.getXpAwarded()).isZero();
        assertThat(event.isFirstCompletion()).isFalse();
    }

    @Test
    @DisplayName("A perfect score counts once per lesson, also when it comes on a later try")
    void firstPerfectScoreCountsOnce() {
        givenLesson(Optional.of(completedWith(50)));
        complete(100);
        assertThat(publishedEvent().isFirstPerfectScore()).isTrue();

        clearInvocations(kafkaEventPublisher);
        givenLesson(Optional.of(completedWith(100)));
        complete(100);
        assertThat(publishedEvent().isFirstPerfectScore()).isFalse();
    }

    @Test
    @DisplayName("Says when the module and the level are done")
    void knowsWhenAModuleIsDone() {
        givenLesson(Optional.empty());
        when(userProgressRepository.findCompleted(eq(userId), anyCollection())).thenReturn(Set.of(lessonId));
        complete(80);
        assertThat(publishedEvent()).extracting(LessonCompletedEvent::isModuleComplete, LessonCompletedEvent::isLevelComplete).containsExactly(false, false);

        clearInvocations(kafkaEventPublisher);
        when(userProgressRepository.findCompleted(eq(userId), anyCollection())).thenReturn(Set.of(lessonId, sameModule));
        complete(80);
        assertThat(publishedEvent()).extracting(LessonCompletedEvent::isModuleComplete, LessonCompletedEvent::isLevelComplete).containsExactly(true, false);

        clearInvocations(kafkaEventPublisher);
        when(userProgressRepository.findCompleted(eq(userId), anyCollection())).thenReturn(Set.of(lessonId, sameModule, sameLevel));
        complete(80);
        assertThat(publishedEvent()).extracting(LessonCompletedEvent::isModuleComplete, LessonCompletedEvent::isLevelComplete).containsExactly(true, true);
        assertThat(publishedEvent().getSeconds()).isEqualTo(200);
    }

    @Test
    @DisplayName("Unknown lesson: saves nothing and publishes nothing")
    void unknownLessonIsRejected() {
        when(lessonCatalog.placeOf(lessonId)).thenThrow(new LessonNotFoundException(lessonId));

        assertThatThrownBy(() -> complete(100)).isInstanceOf(LessonNotFoundException.class);

        verifyNoInteractions(userProgressRepository, kafkaEventPublisher);
    }

    @Test
    @DisplayName("getLessonProgress: Returns NOT_STARTED if no record exists")
    void getLessonProgress_NotStarted() {
        when(userProgressRepository.findByUserIdAndLessonId(userId, lessonId)).thenReturn(Optional.empty());

        UserProgress result = progressService.getLessonProgress(userId, lessonId);

        assertThat(result.getStatus()).isEqualTo("NOT_STARTED");
        assertThat(result.getAttempts()).isEqualTo(0);
    }

    private void givenLesson(Optional<UserProgress> progress) {
        when(lessonCatalog.placeOf(lessonId)).thenReturn(new LessonPlace(XP_REWARD, List.of(lessonId, sameModule), List.of(lessonId, sameModule, sameLevel)));
        when(userProgressRepository.findByUserIdAndLessonId(userId, lessonId)).thenReturn(progress);
    }

    private UserProgress completedWith(int score) {
        return UserProgress.builder()
                .userId(userId)
                .lessonId(lessonId)
                .status("COMPLETED")
                .score(BigDecimal.valueOf(score))
                .attempts(1)
                .xpEarned(XP_REWARD)
                .build();
    }

    private LessonCompletionResponse complete(int score) {
        SaveProgressRequest request = new SaveProgressRequest();
        request.setScore(BigDecimal.valueOf(score));
        request.setSeconds(200);
        return progressService.saveLessonProgress(userId, lessonId, request);
    }

    private LessonCompletedEvent publishedEvent() {
        ArgumentCaptor<LessonCompletedEvent> event = ArgumentCaptor.forClass(LessonCompletedEvent.class);
        verify(kafkaEventPublisher).publishLessonCompleted(event.capture());
        return event.getValue();
    }
}
