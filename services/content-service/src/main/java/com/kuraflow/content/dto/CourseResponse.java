package com.kuraflow.content.dto;

import java.util.List;

/** A whole course at once: the levels, their modules, and the lessons and decks of each one. */
public record CourseResponse(LanguageResponse language, List<LevelOutline> levels) {

    public record LevelOutline(LevelResponse level, List<ModuleOutline> modules) {}

    public record ModuleOutline(ModuleResponse module, List<LessonResponse> lessons, List<FlashcardDeckResponse> decks) {}
}
