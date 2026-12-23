package com.kuraflow.progress.client;

import com.kuraflow.progress.exception.ContentUnavailableException;
import com.kuraflow.progress.exception.FlashcardNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class FlashcardCatalogTest {

    private final UUID cardId = UUID.randomUUID();
    private MockRestServiceServer contentService;
    private FlashcardCatalog catalog;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        contentService = MockRestServiceServer.bindTo(builder).build();
        catalog = new FlashcardCatalog(builder, "http://content");
    }

    @Test
    void acceptsACardThatExists() {
        contentServiceAnswers(withSuccess("{\"id\":\"" + cardId + "\"}", MediaType.APPLICATION_JSON));

        assertThatCode(() -> catalog.requireCard(cardId)).doesNotThrowAnyException();
    }

    @Test
    void reportsACardThatDoesNotExist() {
        contentServiceAnswers(withStatus(HttpStatus.NOT_FOUND));

        assertThatThrownBy(() -> catalog.requireCard(cardId)).isInstanceOf(FlashcardNotFoundException.class);
    }

    @Test
    void reportsAnUnavailableCatalog() {
        contentServiceAnswers(withServerError());

        assertThatThrownBy(() -> catalog.requireCard(cardId)).isInstanceOf(ContentUnavailableException.class);
    }

    private void contentServiceAnswers(ResponseCreator response) {
        contentService.expect(requestTo("http://content/api/content/flashcards/" + cardId)).andRespond(response);
    }
}
