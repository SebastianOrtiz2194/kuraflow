package com.kuraflow.progress.client;

import com.kuraflow.progress.exception.LessonCatalogUnavailableException;
import com.kuraflow.progress.exception.LessonNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class LessonCatalogTest {

    private final UUID lessonId = UUID.randomUUID();
    private MockRestServiceServer contentService;
    private LessonCatalog catalog;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        contentService = MockRestServiceServer.bindTo(builder).build();
        catalog = new LessonCatalog(builder, "http://content");
    }

    @Test
    void readsTheRewardFromTheLesson() {
        contentServiceAnswers(withSuccess("{\"id\":\"" + lessonId + "\",\"xpReward\":15,\"contents\":[]}", MediaType.APPLICATION_JSON));

        assertThat(catalog.xpRewardOf(lessonId)).isEqualTo(15);
    }

    @Test
    void reportsALessonThatDoesNotExist() {
        contentServiceAnswers(withStatus(HttpStatus.NOT_FOUND));

        assertThatThrownBy(() -> catalog.xpRewardOf(lessonId)).isInstanceOf(LessonNotFoundException.class);
    }

    @Test
    void reportsAnUnavailableCatalog() {
        contentServiceAnswers(withServerError());

        assertThatThrownBy(() -> catalog.xpRewardOf(lessonId)).isInstanceOf(LessonCatalogUnavailableException.class);
    }

    private void contentServiceAnswers(ResponseCreator response) {
        contentService.expect(requestTo("http://content/api/content/lessons/" + lessonId)).andRespond(response);
    }
}
