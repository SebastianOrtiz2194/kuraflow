package com.kuraflow.shared.database;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.FlywayException;
import org.flywaydb.core.api.output.MigrateResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MigrationAutoConfigurationTest {

    private final Flyway flyway = mock(Flyway.class);
    private final FlywayMigrationStrategy strategy = new MigrationAutoConfiguration().migrateWithASecondTry();

    @Test
    @DisplayName("A step that another service stopped is tried again")
    void triesAgain() {
        when(flyway.migrate()).thenThrow(new FlywayException("deadlock detected")).thenReturn(new MigrateResult());

        strategy.migrate(flyway);

        verify(flyway, times(2)).migrate();
    }

    @Test
    @DisplayName("A step that never works still stops the service")
    void givesUp() {
        when(flyway.migrate()).thenThrow(new FlywayException("syntax error"));

        assertThatThrownBy(() -> strategy.migrate(flyway)).hasMessage("syntax error");
        verify(flyway, times(2)).migrate();
    }
}
