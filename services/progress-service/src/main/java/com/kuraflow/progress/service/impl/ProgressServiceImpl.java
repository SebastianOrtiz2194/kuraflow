package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.LessonCatalog;
import com.kuraflow.progress.client.LessonCatalog.LessonPlace;
import com.kuraflow.progress.dto.LessonCompletionResponse;
import com.kuraflow.progress.dto.SaveProgressRequest;
import com.kuraflow.progress.entity.UserProgress;
import com.kuraflow.progress.repository.UserProgressRepository;
import com.kuraflow.progress.service.KafkaEventPublisher;
import com.kuraflow.progress.service.ProgressService;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProgressServiceImpl implements ProgressService {

    private static final String COMPLETED = "COMPLETED";
    private static final BigDecimal PERFECT_SCORE = BigDecimal.valueOf(100);

    private final UserProgressRepository userProgressRepository;
    private final LessonCatalog lessonCatalog;
    private final KafkaEventPublisher kafkaEventPublisher;
    private final TransactionTemplate transaction;

    @Override
    public LessonCompletionResponse saveLessonProgress(UUID userId, UUID lessonId, SaveProgressRequest request) {
        LessonPlace place = lessonCatalog.placeOf(lessonId);

        Completion completion;
        try {
            completion = recordCompletion(userId, lessonId, request, place);
        } catch (DataIntegrityViolationException sameLessonCompletedConcurrently) {
            completion = recordCompletion(userId, lessonId, request, place);
        }

        kafkaEventPublisher.publishLessonCompleted(completion.event());
        return completion.response();
    }

    private Completion recordCompletion(UUID userId, UUID lessonId, SaveProgressRequest request, LessonPlace place) {
        BigDecimal score = request.getScore();
        return transaction.execute(status -> {
            UserProgress progress = userProgressRepository.findByUserIdAndLessonId(userId, lessonId)
                    .orElseGet(() -> UserProgress.builder()
                            .userId(userId)
                            .lessonId(lessonId)
                            .startedAt(OffsetDateTime.now())
                            .build());

            boolean firstCompletion = !COMPLETED.equals(progress.getStatus());
            boolean firstPerfectScore = isPerfect(score) && !isPerfect(progress.getScore());
            int xpAwarded = firstCompletion ? place.xpReward() : 0;
            OffsetDateTime now = OffsetDateTime.now();

            progress.setScore(best(progress.getScore(), score));
            progress.setXpEarned(progress.getXpEarned() + xpAwarded);
            progress.setAttempts(progress.getAttempts() + 1);
            progress.setStatus(COMPLETED);
            progress.setCompletedAt(now);
            progress.setLastAccessed(now);
            userProgressRepository.saveAndFlush(progress);
            Set<UUID> done = userProgressRepository.findCompleted(userId, place.levelLessonIds());

            return new Completion(
                    new LessonCompletionResponse(lessonId, progress.getScore(), progress.getAttempts(), xpAwarded),
                    LessonCompletedEvent.builder()
                            .userId(userId)
                            .lessonId(lessonId)
                            .score(score.doubleValue())
                            .xpAwarded(xpAwarded)
                            .firstCompletion(firstCompletion)
                            .firstPerfectScore(firstPerfectScore)
                            .moduleComplete(done.containsAll(place.moduleLessonIds()))
                            .levelComplete(done.containsAll(place.levelLessonIds()))
                            .seconds(request.getSeconds())
                            .timestamp(now.toInstant())
                            .build());
        });
    }

    private static boolean isPerfect(BigDecimal score) {
        return score != null && score.compareTo(PERFECT_SCORE) >= 0;
    }

    private static BigDecimal best(BigDecimal previous, BigDecimal score) {
        return previous == null ? score : previous.max(score);
    }

    private record Completion(LessonCompletionResponse response, LessonCompletedEvent event) {}

    @Override
    @Transactional(readOnly = true)
    public UserProgress getLessonProgress(UUID userId, UUID lessonId) {
        return userProgressRepository.findByUserIdAndLessonId(userId, lessonId)
                .orElse(UserProgress.builder()
                        .userId(userId)
                        .lessonId(lessonId)
                        .status("NOT_STARTED")
                        .attempts(0)
                        .xpEarned(0)
                        .build());
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserProgress> getUserProgressList(UUID userId) {
        return userProgressRepository.findByUserId(userId);
    }

    /** Practice earns nothing and changes no lesson, but it is a day of study. */
    @Override
    public void recordPractice(UUID userId) {
        kafkaEventPublisher.publishPracticeCompleted(PracticeCompletedEvent.builder().userId(userId).timestamp(Instant.now()).build());
    }
}
