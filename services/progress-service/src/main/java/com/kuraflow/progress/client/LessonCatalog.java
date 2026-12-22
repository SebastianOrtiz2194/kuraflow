package com.kuraflow.progress.client;

import com.kuraflow.progress.exception.LessonCatalogUnavailableException;
import com.kuraflow.progress.exception.LessonNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.UUID;

@Component
public class LessonCatalog {

    private final RestClient contentService;

    public LessonCatalog(RestClient.Builder builder, @Value("${app.content-service.base-url}") String baseUrl) {
        this.contentService = builder.baseUrl(baseUrl).build();
    }

    public int xpRewardOf(UUID lessonId) {
        try {
            Lesson lesson = contentService.get()
                    .uri("/api/content/lessons/{id}", lessonId)
                    .retrieve()
                    .body(Lesson.class);
            return lesson == null || lesson.xpReward() == null ? 0 : lesson.xpReward();
        } catch (HttpClientErrorException.NotFound e) {
            throw new LessonNotFoundException(lessonId);
        } catch (RestClientException e) {
            throw new LessonCatalogUnavailableException(e);
        }
    }

    private record Lesson(Integer xpReward) {}
}
