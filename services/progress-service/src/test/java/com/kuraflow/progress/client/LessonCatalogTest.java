package com.kuraflow.progress.client;

import com.kuraflow.progress.client.LessonCatalog.LessonPlace;
import com.kuraflow.progress.exception.ContentUnavailableException;
import com.kuraflow.progress.exception.LessonNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

import java.util.List;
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
    void readsTheRewardAndTheLessonsAround() {
        UUID other = UUID.randomUUID();
        contentServiceAnswers(withSuccess(
                "{\"xpReward\":15,\"moduleLessonIds\":[\"%1$s\"],\"levelLessonIds\":[\"%1$s\",\"%2$s\"]}".formatted(lessonId, other), MediaType.APPLICATION_JSON));

        assertThat(catalog.placeOf(lessonId)).isEqualTo(new LessonPlace(15, List.of(lessonId), List.of(lessonId, other)));
    }

    @Test
    void reportsALessonThatDoesNotExist() {
        contentServiceAnswers(withStatus(HttpStatus.NOT_FOUND));

        assertThatThrownBy(() -> catalog.placeOf(lessonId)).isInstanceOf(LessonNotFoundException.class);
    }

    @Test
    void reportsAnUnavailableCatalog() {
        contentServiceAnswers(withServerError());

        assertThatThrownBy(() -> catalog.placeOf(lessonId)).isInstanceOf(ContentUnavailableException.class);
    }

    private void contentServiceAnswers(ResponseCreator response) {
        contentService.expect(requestTo("http://content/api/content/lessons/" + lessonId + "/place")).andRespond(response);
    }
}
