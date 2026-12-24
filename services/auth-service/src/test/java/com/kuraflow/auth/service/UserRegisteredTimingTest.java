package com.kuraflow.auth.service;

import com.kuraflow.auth.dto.RegisterRequest;
import com.kuraflow.auth.util.JwtUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-only",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=true"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({AuthService.class, UserRegisteredPublisher.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class UserRegisteredTimingTest {

    private static final String EMAIL = "new@kuraflow.com";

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
    @MockitoBean
    private KafkaTemplate<String, Object> kafkaTemplate;

    @Test
    @DisplayName("Other services can already read the account, password included, when user.registered is sent")
    void announcesTheAccountOnlyAfterItIsCommitted() {
        List<String> passwordsVisibleToOthers = new CopyOnWriteArrayList<>();
        when(passwordEncoder.encode("Password123!")).thenReturn("hashed");
        when(kafkaTemplate.send(eq("user.registered"), anyString(), any())).thenAnswer(call -> {
            passwordsVisibleToOthers.addAll(readPasswordFromAnotherConnection());
            return CompletableFuture.completedFuture(null);
        });

        authService.register(new RegisterRequest(EMAIL, "Password123!", "New User"));

        assertThat(passwordsVisibleToOthers).containsExactly("hashed");
    }

    private List<String> readPasswordFromAnotherConnection() {
        return CompletableFuture.supplyAsync(() -> jdbc.queryForList(
                "select password_hash from user_schema.users where email = ?", String.class, EMAIL)).join();
    }
}
