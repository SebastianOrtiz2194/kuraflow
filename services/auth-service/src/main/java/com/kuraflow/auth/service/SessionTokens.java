package com.kuraflow.auth.service;

public record SessionTokens(String email, String accessToken, String refreshToken) {
}
