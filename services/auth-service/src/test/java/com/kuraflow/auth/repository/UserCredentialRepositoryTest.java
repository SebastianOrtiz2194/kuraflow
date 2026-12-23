package com.kuraflow.auth.repository;

import com.kuraflow.auth.entity.UserCredential;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-only",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=true"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class UserCredentialRepositoryTest {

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
    private UserCredentialRepository users;
    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void aNewPasswordDoesNotUndoAProfileChangeMadeByAnotherService() {
        UUID hana = save("hana@kuraflow.com", null);
        UUID ken = save("ken@kuraflow.com", "ken-hash");
        jdbc.update("update user_schema.users set display_name = 'Hana K.' where id = ?", hana);

        assertThat(users.updatePasswordHash(hana, "new-hash", OffsetDateTime.now())).isEqualTo(1);

        UserCredential changed = users.findById(hana).orElseThrow();
        assertThat(changed.getPasswordHash()).isEqualTo("new-hash");
        assertThat(changed.getDisplayName()).isEqualTo("Hana K.");
        assertThat(users.findById(ken).orElseThrow().getPasswordHash()).isEqualTo("ken-hash");
    }

    private UUID save(String email, String hash) {
        return users.save(UserCredential.builder().id(UUID.randomUUID()).email(email).displayName("Hana")
                .passwordHash(hash).build()).getId();
    }
}
