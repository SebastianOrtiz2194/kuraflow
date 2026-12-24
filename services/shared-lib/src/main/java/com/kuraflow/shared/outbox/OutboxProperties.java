package com.kuraflow.shared.outbox;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param table with its schema, like progress_schema.outbox */
@ConfigurationProperties("kuraflow.outbox")
public record OutboxProperties(String table) {
    public OutboxProperties {
        if (!table.matches("[a-z_]+\\.[a-z_]+")) {
            throw new IllegalArgumentException("Not the name of a table: " + table);
        }
    }
}
