package com.kuraflow.user.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class PushSubscriptionRequestTest {

    private static final Validator VALIDATOR = Validation.buildDefaultValidatorFactory().getValidator();

    @ParameterizedTest
    @ValueSource(strings = {
            "https://fcm.googleapis.com/fcm/send/abc:def",
            "https://jmt17.google.com/fcm/send/abc",
            "https://updates.push.services.mozilla.com/wpush/v2/abc",
            "https://web.push.apple.com/abc",
            "https://db5p.notify.windows.com/w/?token=abc"
    })
    void acceptsTheBrowsers(String endpoint) {
        assertThat(VALIDATOR.validate(request(endpoint))).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "http://fcm.googleapis.com/abc",
            "https://example.com/abc",
            "https://fcm.googleapis.com.example.com/abc",
            "https://example.com/fcm.googleapis.com/abc",
            "https://notgoogleapis.com/abc"
    })
    void refusesOtherAddresses(String endpoint) {
        assertThat(VALIDATOR.validate(request(endpoint))).hasSize(1);
    }

    private static PushSubscriptionRequest request(String endpoint) {
        PushSubscriptionRequest request = new PushSubscriptionRequest();
        request.setEndpoint(endpoint);
        request.setP256dh("key");
        request.setAuth("auth");
        return request;
    }
}
