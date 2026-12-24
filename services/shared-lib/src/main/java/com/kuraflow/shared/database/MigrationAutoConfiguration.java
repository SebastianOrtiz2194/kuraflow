package com.kuraflow.shared.database;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.FlywayException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;

/**
 * The services start together and share a database. When two of them change the same table at once, PostgreSQL stops
 * one and undoes its step. The other one is done a moment later, so a second try works.
 */
@AutoConfiguration
@ConditionalOnClass({Flyway.class, FlywayMigrationStrategy.class})
public class MigrationAutoConfiguration {

    private static final Logger log = LoggerFactory.getLogger(MigrationAutoConfiguration.class);

    @Bean
    FlywayMigrationStrategy migrateWithASecondTry() {
        return flyway -> {
            try {
                flyway.migrate();
            } catch (FlywayException e) {
                log.warn("The database could not be prepared, trying once more", e);
                flyway.migrate();
            }
        };
    }
}
