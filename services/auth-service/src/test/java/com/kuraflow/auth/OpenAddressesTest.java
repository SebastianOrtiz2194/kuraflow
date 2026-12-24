package com.kuraflow.auth;

import com.kuraflow.testsupport.ApiDescription;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The whole service, with what is open and what is not. */
@SpringBootTest(properties = {"jwt.secret=test-secret-that-is-at-least-32-bytes-long", "spring.kafka.bootstrap-servers=localhost:1"})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class OpenAddressesTest {

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");
    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.data.redis.host", REDIS::getHost);
        registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
    }

    @Autowired
    private MockMvc mvc;

    @Test
    @DisplayName("The API docs open without a token")
    void docsAreOpen() throws Exception {
        mvc.perform(get("/api-docs")).andExpect(status().isOk()).andExpect(jsonPath("$.paths['/api/auth/login']").exists());
        mvc.perform(get("/swagger-ui.html")).andExpect(status().is3xxRedirection());
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Unknown addresses are 404, and only the health is open for monitoring")
    void theRest() throws Exception {
        mvc.perform(get("/api/auth/nothing")).andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("There is nothing at this address"));
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mvc.perform(get("/actuator/env")).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("The web app knows this version of the API")
    void apiDescriptionIsUpToDate() throws Exception {
        ApiDescription.isUpToDate(mvc, "auth");
    }
}
