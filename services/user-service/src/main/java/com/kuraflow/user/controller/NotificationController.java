package com.kuraflow.user.controller;

import com.kuraflow.shared.security.CustomUserDetails;
import com.kuraflow.user.dto.PushSubscriptionRequest;
import com.kuraflow.user.dto.PushUnsubscribeRequest;
import com.kuraflow.user.service.PushSubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final PushSubscriptionService pushSubscriptionService;

    @PostMapping("/subscribe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void subscribe(@AuthenticationPrincipal CustomUserDetails user, @Valid @RequestBody PushSubscriptionRequest request) {
        pushSubscriptionService.subscribe(user.getId(), request);
    }

    @PostMapping("/unsubscribe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsubscribe(@AuthenticationPrincipal CustomUserDetails user, @Valid @RequestBody PushUnsubscribeRequest request) {
        pushSubscriptionService.unsubscribe(user.getId(), request.endpoint());
    }
}
