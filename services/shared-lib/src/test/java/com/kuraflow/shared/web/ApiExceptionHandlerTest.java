package com.kuraflow.shared.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ApiExceptionHandlerTest {

    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new Lessons()).setControllerAdvice(new Handler()).build();

    @Test
    @DisplayName("An unknown address is 404, not a mistake of ours")
    void unknownAddress() throws Exception {
        mvc.perform(get("/nothing/here")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("There is nothing at this address"))
                .andExpect(jsonPath("$.path").value("/nothing/here"));
    }

    @Test
    @DisplayName("A wrong method, a missing parameter and an odd id each have their own status")
    void wrongRequests() throws Exception {
        mvc.perform(put("/lessons")).andExpect(status().isMethodNotAllowed());
        mvc.perform(get("/search")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(containsString("name")));
        mvc.perform(get("/lessons/not-an-id")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Malformed request"));
        mvc.perform(post("/lessons").contentType(MediaType.APPLICATION_JSON).content("{oops")).andExpect(status().isBadRequest());
        mvc.perform(post("/lessons").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\" \"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.validationErrors.title").exists());
    }

    @Test
    @DisplayName("A mistake of ours is 500, and doesn't tell what happened inside")
    void ourMistake() throws Exception {
        mvc.perform(get("/broken")).andExpect(status().isInternalServerError())
                .andExpect(content().string(not(containsString("secret table"))));
    }

    @RestControllerAdvice
    static class Handler extends ApiExceptionHandler {}

    record Lesson(@NotBlank String title) {}

    @RestController
    static class Lessons {
        @GetMapping("/lessons/{id}")
        String one(@PathVariable("id") UUID id) {
            return id.toString();
        }

        @GetMapping("/search")
        String search(@RequestParam("name") String name) {
            return name;
        }

        @PostMapping("/lessons")
        String create(@Valid @RequestBody Lesson lesson) {
            return lesson.title();
        }

        @GetMapping("/broken")
        String broken() {
            throw new NullPointerException("secret table");
        }
    }
}
