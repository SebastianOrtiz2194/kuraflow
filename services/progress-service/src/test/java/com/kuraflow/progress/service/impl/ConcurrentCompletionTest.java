package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.LessonCatalog;
import com.kuraflow.progress.client.LessonCatalog.LessonPlace;
import com.kuraflow.progress.dto.LessonCompletionResponse;
import com.kuraflow.progress.dto.SaveProgressRequest;
import com.kuraflow.progress.service.KafkaEventPublisher;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.RepeatedTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(ProgressServiceImpl.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class ConcurrentCompletionTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private ProgressServiceImpl progressService;
    @MockitoBean
    private LessonCatalog lessonCatalog;
    @MockitoBean
    private KafkaEventPublisher kafkaEventPublisher;

    @RepeatedTest(10)
    @DisplayName("Two devices completing the same lesson at once earn its XP only once")
    void awardsTheRewardOnce() {
        CyclicBarrier bothRequestsArrived = new CyclicBarrier(2);
        when(lessonCatalog.placeOf(any())).thenAnswer(call -> {
            bothRequestsArrived.await(5, TimeUnit.SECONDS);
            return new LessonPlace(15, List.of(), List.of());
        });
        UUID userId = UUID.randomUUID();
        UUID lessonId = UUID.randomUUID();

        List<LessonCompletionResponse> responses = Stream.of(1, 2)
                .map(device -> CompletableFuture.supplyAsync(() -> complete(userId, lessonId)))
                .toList().stream()
                .map(CompletableFuture::join)
                .toList();

        assertThat(responses).extracting(LessonCompletionResponse::xpAwarded).containsExactlyInAnyOrder(15, 0);
        assertThat(progressService.getLessonProgress(userId, lessonId).getXpEarned()).isEqualTo(15);
    }

    private LessonCompletionResponse complete(UUID userId, UUID lessonId) {
        SaveProgressRequest request = new SaveProgressRequest();
        request.setScore(BigDecimal.valueOf(100));
        return progressService.saveLessonProgress(userId, lessonId, request);
    }
}
