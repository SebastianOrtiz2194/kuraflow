package com.kuraflow.progress.client;

import com.kuraflow.progress.exception.ContentUnavailableException;
import com.kuraflow.progress.exception.FlashcardNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.UUID;

@Component
public class FlashcardCatalog {

    private final RestClient contentService;

    public FlashcardCatalog(RestClient.Builder builder, @Value("${app.content-service.base-url}") String baseUrl) {
        this.contentService = builder.baseUrl(baseUrl).build();
    }

    public void requireCard(UUID flashcardId) {
        try {
            contentService.get()
                    .uri("/api/content/flashcards/{id}", flashcardId)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.NotFound e) {
            throw new FlashcardNotFoundException(flashcardId);
        } catch (RestClientException e) {
            throw new ContentUnavailableException("Flashcards", e);
        }
    }
}
