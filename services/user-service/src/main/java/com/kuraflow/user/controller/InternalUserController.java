package com.kuraflow.user.controller;

import com.kuraflow.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** For the other services. The gateway has no way to these addresses. */
@RestController
@RequestMapping("/api/system/users")
@RequiredArgsConstructor
public class InternalUserController {

    private final UserService userService;

    @GetMapping("/{id}/following")
    public List<UUID> getFollowingIds(@PathVariable UUID id) {
        return userService.getFollowingIds(id);
    }
}
