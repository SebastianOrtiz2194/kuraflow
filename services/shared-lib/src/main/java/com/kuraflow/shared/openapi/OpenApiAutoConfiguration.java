package com.kuraflow.shared.openapi;

import io.swagger.v3.oas.models.media.Schema;
import jakarta.annotation.Nullable;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springdoc.core.customizers.PropertyCustomizer;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

/**
 * The web app takes its types from the descriptions of the APIs, so they have to say which fields can be missing:
 * the ones with {@link Nullable}. All the others are always there.
 */
@AutoConfiguration
@ConditionalOnClass(OpenApiCustomizer.class)
public class OpenApiAutoConfiguration {

    private static final String CAN_BE_MISSING = "x-can-be-missing";

    @Bean
    PropertyCustomizer markMissingFields() {
        return (property, type) -> {
            boolean canBeMissing = type.getCtxAnnotations() != null
                    && Arrays.stream(type.getCtxAnnotations()).anyMatch(annotation -> annotation.annotationType() == Nullable.class);
            if (canBeMissing) {
                property.addExtension(CAN_BE_MISSING, true);
            }
            return property;
        };
    }

    @Bean
    OpenApiCustomizer everythingElseIsRequired() {
        return api -> {
            // The address is the one of the computer that wrote the description.
            api.setServers(null);
            if (api.getComponents() == null || api.getComponents().getSchemas() == null) {
                return;
            }
            for (Schema<?> schema : api.getComponents().getSchemas().values()) {
                Map<String, Schema> fields = schema.getProperties();
                if (fields != null) {
                    List<String> required = fields.entrySet().stream()
                            .filter(field -> field.getValue().getExtensions() == null || !field.getValue().getExtensions().containsKey(CAN_BE_MISSING))
                            .map(Map.Entry::getKey).toList();
                    schema.setRequired(required.isEmpty() ? null : required);
                }
            }
        };
    }
}
