package com.kuraflow.auth.service;

import com.kuraflow.auth.dto.RegisterRequest;
import com.kuraflow.auth.util.JwtUtils;
import com.kuraflow.shared.outbox.OutboxAutoConfiguration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.kafka.autoconfigure.KafkaAutoConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

/** Kafka is not there, so the messages stay where the test can see them. */
@DataJpaTest(properties = {"spring.kafka.bootstrap-servers=localhost:1", "spring.kafka.producer.properties.max.block.ms=500"})
@ImportAutoConfiguration({KafkaAutoConfiguration.class, JacksonAutoConfiguration.class, OutboxAutoConfiguration.class})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(AuthService.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class RegisterTogetherTest {

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private AuthService authService;
    @Autowired
    private JdbcTemplate jdbc;
    @MockitoBean
    private PasswordEncoder passwordEncoder;
    @MockitoBean
    private JwtUtils jwtUtils;
    @MockitoBean
    private AuthenticationManager authenticationManager;
    @MockitoBean
    private UserDetailsService userDetailsService;
    @MockitoBean
    private RefreshTokenStore refreshTokenStore;

    @Test
    @DisplayName("The account and the message about it are saved together, or not at all")
    void bothOrNone() {
        when(passwordEncoder.encode("Password123!")).thenReturn("hashed");

        authService.register(new RegisterRequest("new@kuraflow.com", "Password123!", "New User"));

        assertThat(jdbc.queryForObject("SELECT password_hash FROM auth_schema.credentials WHERE email = 'new@kuraflow.com'", String.class)).isEqualTo("hashed");
        assertThat(jdbc.queryForObject("SELECT payload FROM auth_schema.outbox", String.class))
                .contains("new@kuraflow.com", "New User").doesNotContain("hashed", "Password123!");

        doThrow(new IllegalStateException("Redis is away")).when(refreshTokenStore).create(any(), any(), any(), any());
        assertThatThrownBy(() -> authService.register(new RegisterRequest("second@kuraflow.com", "Password123!", "Second")))
                .hasMessage("Redis is away");

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM auth_schema.credentials", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM auth_schema.outbox", Integer.class)).isEqualTo(1);
    }
}
