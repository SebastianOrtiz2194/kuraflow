package com.kuraflow.progress.dto;

/** The learner's cards by how long they stay away: up to a week, up to three weeks, and longer. */
public record CardStages(long started, long familiar, long known) {}
