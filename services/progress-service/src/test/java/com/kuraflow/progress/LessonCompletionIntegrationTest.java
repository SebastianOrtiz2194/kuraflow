package com.kuraflow.progress;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.kuraflow.progress.client.LessonCatalog;
import com.kuraflow.progress.client.LessonCatalog.LessonPlace;
import com.kuraflow.testsupport.ApiDescription;
import com.kuraflow.shared.security.JwtClaims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** From the request of the browser to the message on Kafka. */
@SpringBootTest(properties = "jwt.secret=" + LessonCompletionIntegrationTest.SECRET)
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class LessonCompletionIntegrationTest {

    static final String SECRET = "test-secret-that-is-at-least-32-bytes-long";

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");
    @Container
    @SuppressWarnings("resource")
    static final ConfluentKafkaContainer KAFKA = new ConfluentKafkaContainer("confluentinc/cp-kafka:8.1.1");

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.kafka.bootstrap-servers", KAFKA::getBootstrapServers);
    }

    @Autowired
    private MockMvc mockMvc;
    @MockitoBean
    private LessonCatalog lessonCatalog;

    private final UUID userId = UUID.randomUUID();
    private final UUID lessonId = UUID.randomUUID();

    @Test
    @DisplayName("Finishing a lesson saves it and tells the other services, and the second time pays nothing")
    void finishingALesson() throws Exception {
        when(lessonCatalog.placeOf(lessonId)).thenReturn(new LessonPlace(20, List.of(lessonId), List.of(lessonId, UUID.randomUUID())));

        finish(100).andExpect(jsonPath("$.xpAwarded").value(20));
        finish(50).andExpect(jsonPath("$.xpAwarded").value(0)).andExpect(jsonPath("$.bestScore").value(100));
        mockMvc.perform(get("/api/progress").header("Authorization", token()))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].status").value("COMPLETED"));

        List<ConsumerRecord<String, String>> messages = messagesOn("lesson.completed", 2);
        assertThat(messages).allSatisfy(message ->
                assertThat(new String(message.headers().lastHeader("__TypeId__").value(), StandardCharsets.UTF_8)).isEqualTo("lessonCompleted"));
        JsonNode first = new ObjectMapper().readTree(messages.get(0).value());
        assertThat(first.get("userId").asText()).isEqualTo(userId.toString());
        assertThat(first.get("xpAwarded").asInt()).isEqualTo(20);
        assertThat(first.get("firstCompletion").asBoolean()).isTrue();
        assertThat(first.get("moduleComplete").asBoolean()).isTrue();
        assertThat(first.get("levelComplete").asBoolean()).isFalse();
        assertThat(new ObjectMapper().readTree(messages.get(1).value()).get("xpAwarded").asInt()).isZero();
    }

    @Test
    @DisplayName("The web app knows this version of the API")
    void apiDescriptionIsUpToDate() throws Exception {
        ApiDescription.isUpToDate(mockMvc, "progress");
    }

    private org.springframework.test.web.servlet.ResultActions finish(int score) throws Exception {
        return mockMvc.perform(post("/api/progress/lessons/{id}", lessonId)
                .header("Authorization", token())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"score\":" + score + ",\"seconds\":200}")).andExpect(status().isOk());
    }

    private String token() {
        return "Bearer " + Jwts.builder()
                .subject("hana@kuraflow.dev")
                .claim(JwtClaims.TOKEN_TYPE, JwtClaims.ACCESS_TOKEN)
                .claim(JwtClaims.USER_ID, userId.toString())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }

    private static List<ConsumerRecord<String, String>> messagesOn(String topic, int count) {
        Map<String, Object> config = Map.of("bootstrap.servers", KAFKA.getBootstrapServers(), "group.id", "test", "auto.offset.reset", "earliest");
        try (KafkaConsumer<String, String> consumer = new KafkaConsumer<>(config, new StringDeserializer(), new StringDeserializer())) {
            consumer.subscribe(List.of(topic));
            List<ConsumerRecord<String, String>> messages = new ArrayList<>();
            await().atMost(Duration.ofSeconds(20)).until(() -> {
                consumer.poll(Duration.ofMillis(500)).forEach(messages::add);
                return messages.size() >= count;
            });
            return messages;
        }
    }
}
