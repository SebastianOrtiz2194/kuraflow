package com.kuraflow.content.controller;

import com.kuraflow.content.dto.CourseResponse;
import com.kuraflow.content.service.CourseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/content/courses")
@RequiredArgsConstructor
@Tag(name = "Course API", description = "Everything of a course in one answer")
public class CourseController {

    private final CourseService courseService;

    @GetMapping("/{code}")
    @Operation(summary = "Get a course with its levels, modules, lessons and decks")
    public CourseResponse getCourse(@PathVariable String code) {
        return courseService.getCourse(code);
    }
}
