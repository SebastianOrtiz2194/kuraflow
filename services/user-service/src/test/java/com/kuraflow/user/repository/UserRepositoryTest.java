package com.kuraflow.user.repository;

import com.kuraflow.user.entity.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class UserRepositoryTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("Saving a profile over an existing account keeps the account's password")
    void savingAProfileKeepsThePassword() {
        UUID id = UUID.randomUUID();
        jdbc.update("insert into user_schema.users (id, email, password_hash, display_name) values (?, ?, ?, ?)",
                id, "new@kuraflow.com", "hashed", "New User");

        userRepository.saveAndFlush(User.builder()
                .id(id)
                .email("new@kuraflow.com")
                .displayName("Renamed User")
                .build());

        assertThat(jdbc.queryForMap("select display_name, password_hash from user_schema.users where id = ?", id))
                .containsEntry("display_name", "Renamed User")
                .containsEntry("password_hash", "hashed");
    }
}
