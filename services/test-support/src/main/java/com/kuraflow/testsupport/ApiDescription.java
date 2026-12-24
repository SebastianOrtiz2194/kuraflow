package com.kuraflow.testsupport;

import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.TreeMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** Compares the description of a running service with the file that the web app takes its types from. */
public final class ApiDescription {

    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(SerializationFeature.INDENT_OUTPUT, SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS).build();

    private ApiDescription() {
    }

    /** With -DupdateApi=true it writes the file instead. */
    public static void isUpToDate(MockMvc mvc, String service) throws Exception {
        byte[] answer = mvc.perform(get("/api-docs")).andReturn().getResponse().getContentAsByteArray();
        Map<?, ?> description = JSON.readValue(answer, TreeMap.class);
        String current = JSON.writeValueAsString(description).replace("\r\n", "\n") + "\n";

        Path file = Path.of("..", "..", "frontend", "api", service + ".json");
        if (Boolean.getBoolean("updateApi")) {
            Files.createDirectories(file.getParent());
            Files.writeString(file, current);
        }
        assertThat(Files.readString(file, StandardCharsets.UTF_8))
                .as("The API of %s changed. Run scripts/update-api.sh, so that the web app knows about it", service)
                .isEqualTo(current);
    }
}
