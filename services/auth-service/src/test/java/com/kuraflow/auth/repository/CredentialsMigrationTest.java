package com.kuraflow.auth.repository;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;

/** Accounts from the time when both services used one table, whichever service starts first. */
@Testcontainers(disabledWithoutDocker = true)
class CredentialsMigrationTest {

    private static final String AUTH = "classpath:db/migration";
    private static final String USERS = "filesystem:../user-service/src/main/resources/db/migration";

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    @Test
    @DisplayName("auth-service first: it takes the accounts and leaves no password behind")
    void authFirst() {
        JdbcTemplate jdbc = oldDatabase("auth_first");
        migrate(jdbc, "auth_schema", AUTH, "latest");
        migrate(jdbc, "user_schema", USERS, "latest");
        assertMoved(jdbc);
    }

    @Test
    @DisplayName("user-service first: it keeps the passwords until auth-service has them")
    void usersFirst() {
        JdbcTemplate jdbc = oldDatabase("users_first");
        migrate(jdbc, "user_schema", USERS, "latest");
        migrate(jdbc, "auth_schema", AUTH, "latest");
        assertMoved(jdbc);
    }

    @Test
    @DisplayName("A new database works in both orders")
    void newDatabase() {
        for (String name : new String[]{"new_auth_first", "new_users_first"}) {
            JdbcTemplate jdbc = database(name);
            if (name.equals("new_auth_first")) migrate(jdbc, "auth_schema", AUTH, "latest");
            migrate(jdbc, "user_schema", USERS, "latest");
            if (name.equals("new_users_first")) migrate(jdbc, "auth_schema", AUTH, "latest");
            assertThat(passwordColumns(jdbc)).isZero();
        }
    }

    private static void assertMoved(JdbcTemplate jdbc) {
        assertThat(jdbc.queryForMap("SELECT email, password_hash FROM auth_schema.credentials"))
                .containsEntry("email", "hana@kuraflow.com").containsEntry("password_hash", "hana-hash");
        assertThat(passwordColumns(jdbc)).isZero();
        assertThat(jdbc.queryForObject("SELECT display_name FROM user_schema.users", String.class)).isEqualTo("Hana");
        assertThat(jdbc.queryForObject("SELECT payload FROM user_schema.outbox", String.class)).contains("\"displayName\" : \"Hana\"", "\"timezone\" : \"UTC\"");
    }

    private static Integer passwordColumns(JdbcTemplate jdbc) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'user_schema' AND column_name = 'password_hash'", Integer.class);
    }

    private static JdbcTemplate oldDatabase(String name) {
        JdbcTemplate jdbc = database(name);
        migrate(jdbc, "user_schema", USERS, "4");
        jdbc.update("INSERT INTO user_schema.users (email, password_hash, display_name) VALUES ('hana@kuraflow.com', 'hana-hash', 'Hana')");
        return jdbc;
    }

    private static JdbcTemplate database(String name) {
        new JdbcTemplate(source(POSTGRES.getDatabaseName())).execute("CREATE DATABASE " + name);
        return new JdbcTemplate(source(name));
    }

    private static DriverManagerDataSource source(String database) {
        String url = "jdbc:postgresql://" + POSTGRES.getHost() + ":" + POSTGRES.getMappedPort(5432) + "/" + database;
        return new DriverManagerDataSource(url, POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private static void migrate(JdbcTemplate jdbc, String schema, String location, String target) {
        Flyway.configure().dataSource(jdbc.getDataSource()).schemas(schema).defaultSchema(schema).locations(location).target(target).load().migrate();
    }
}
