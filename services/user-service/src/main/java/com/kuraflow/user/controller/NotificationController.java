package com.kuraflow.user.controller;

import com.kuraflow.shared.security.CustomUserDetails;
import com.kuraflow.user.dto.NotificationResponse;
import com.kuraflow.user.dto.PushSubscriptionRequest;
import com.kuraflow.user.dto.PushUnsubscribeRequest;
import com.kuraflow.user.service.NotificationService;
import com.kuraflow.user.service.PushSubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final PushSubscriptionService pushSubscriptionService;

    @GetMapping
    public List<NotificationResponse> latest(@AuthenticationPrincipal CustomUserDetails user) {
        return notificationService.latest(user.getId());
    }

    @PostMapping("/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@AuthenticationPrincipal CustomUserDetails user) {
        notificationService.markAllRead(user.getId());
    }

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
