package com.kuraflow.user.service;

import com.kuraflow.user.dto.PublicUserProfileResponse;
import com.kuraflow.user.dto.SettingsDto;
import com.kuraflow.user.dto.UpdateProfileRequest;
import com.kuraflow.user.dto.UserBriefResponse;
import com.kuraflow.user.dto.UserProfileResponse;
import com.kuraflow.user.entity.NotificationType;
import com.kuraflow.user.entity.User;
import com.kuraflow.user.entity.UserFollow;
import com.kuraflow.user.entity.UserFollowId;
import com.kuraflow.user.entity.UserSettings;
import com.kuraflow.user.exception.UserNotFoundException;
import com.kuraflow.user.repository.NotificationRepository;
import com.kuraflow.user.repository.UserFollowRepository;
import com.kuraflow.user.repository.UserRepository;
import com.kuraflow.user.repository.UserSettingsRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserFollowRepository userFollowRepository;
    private final UserSettingsRepository userSettingsRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    @Transactional
    public UserProfileResponse getOrProvisionOwnProfile(UUID userId, String email) {
        User user = userRepository.findById(userId)
                .orElseGet(() -> autoProvisionUser(userId, email, null));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public PublicUserProfileResponse getPublicProfile(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        return new PublicUserProfileResponse(
                user.getId(),
                user.getDisplayName(),
                user.getAvatarUrl(),
                user.getPreferredLanguageId(),
                user.getCurrentLevelId(),
                user.getCreatedAt(),
                userFollowRepository.countByFollowedId(userId),
                userFollowRepository.countByFollowerId(userId));
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, String email, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseGet(() -> autoProvisionUser(userId, email, null));

        if (request.getDisplayName() != null) {
            user.setDisplayName(request.getDisplayName().trim());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl());
        }
        if (request.getPreferredLanguageId() != null) {
            user.setPreferredLanguageId(request.getPreferredLanguageId());
        }
        if (request.getCurrentLevelId() != null) {
            user.setCurrentLevelId(request.getCurrentLevelId());
        }
        if (request.getTimezone() != null) {
            user.setTimezone(requireKnownTimezone(request.getTimezone()));
        }

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public SettingsDto saveSettings(UUID userId, String email, SettingsDto settings) {
        if (!userRepository.existsById(userId)) {
            autoProvisionUser(userId, email, null);
        }
        userSettingsRepository.save(UserSettings.builder()
                .userId(userId)
                .course(settings.course())
                .dailyGoal(settings.dailyGoal())
                .sounds(settings.sounds())
                .theme(settings.theme())
                .reminderEmails(settings.reminderEmails())
                .build());
        return settings;
    }

    private static SettingsDto toDto(UserSettings settings) {
        return new SettingsDto(settings.getCourse(), settings.getDailyGoal(), settings.isSounds(), settings.getTheme(), settings.isReminderEmails());
    }

    private static String requireKnownTimezone(String timezone) {
        if (!ZoneId.getAvailableZoneIds().contains(timezone)) {
            throw new IllegalArgumentException("Unknown timezone: " + timezone + " (use an IANA zone such as Asia/Tokyo)");
        }
        return timezone;
    }

    public List<UserBriefResponse> searchUsers(String query) {
        if (query == null || query.trim().isEmpty()) {
            return List.of();
        }
        List<User> users = userRepository.findByDisplayNameContainingIgnoreCase(query.trim());
        return users.stream()
                .limit(20)
                .map(u -> UserBriefResponse.builder()
                        .id(u.getId())
                        .displayName(u.getDisplayName())
                        .avatarUrl(u.getAvatarUrl())
                        .build())
                .toList();
    }

    @Transactional
    public void followUser(UUID followerId, UUID followedId) {
        if (followerId.equals(followedId)) {
            throw new IllegalArgumentException("Cannot follow yourself");
        }
        if (!userRepository.existsById(followedId)) {
            throw new UserNotFoundException(followedId);
        }
        UserFollowId id = new UserFollowId(followerId, followedId);
        if (!userFollowRepository.existsById(id)) {
            UserFollow follow = UserFollow.builder()
                    .followerId(followerId)
                    .followedId(followedId)
                    .build();
            userFollowRepository.save(follow);
            userRepository.findById(followerId).ifPresent(follower -> notificationService.add(
                    followedId, NotificationType.FOLLOWER, followerId.toString(),
                    follower.getDisplayName() + " follows you", "Find them on the leaderboard, with your friends."));
        }
    }

    @Transactional
    public void unfollowUser(UUID followerId, UUID followedId) {
        UserFollowId id = new UserFollowId(followerId, followedId);
        if (userFollowRepository.existsById(id)) {
            userFollowRepository.deleteById(id);
        }
    }

    public List<UUID> getFollowingIds(UUID userId) {
        return userFollowRepository.findFollowedIdsByFollowerId(userId);
    }

    public List<UUID> getFollowerIds(UUID userId) {
        return userFollowRepository.findFollowerIdsByFollowedId(userId);
    }

    @Transactional
    public User autoProvisionUser(UUID userId, String email, String displayName) {
        log.info("Auto-provisioning missing user record for userId: {}", userId);
        String resolvedEmail = email != null ? email : userId.toString().substring(0, 8) + "@kuraflow.local";
        String resolvedName = displayName != null ? displayName : "Learner " + userId.toString().substring(0, 4);

        User user = User.builder()
                .id(userId)
                .email(resolvedEmail)
                .displayName(resolvedName)
                .authProvider("local")
                .timezone("UTC")
                .createdAt(OffsetDateTime.now())
                .updatedAt(OffsetDateTime.now())
                .build();
        return userRepository.save(user);
    }

    private UserProfileResponse toResponse(User user) {
        long followersCount = userFollowRepository.countByFollowedId(user.getId());
        long followingCount = userFollowRepository.countByFollowerId(user.getId());
        
        return UserProfileResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .avatarUrl(user.getAvatarUrl())
                .authProvider(user.getAuthProvider())
                .preferredLanguageId(user.getPreferredLanguageId())
                .currentLevelId(user.getCurrentLevelId())
                .timezone(user.getTimezone())
                .createdAt(user.getCreatedAt())
                .followersCount(followersCount)
                .followingCount(followingCount)
                .unreadNotifications(notificationRepository.countByUserIdAndReadAtIsNull(user.getId()))
                .settings(userSettingsRepository.findById(user.getId()).map(UserService::toDto).orElse(null))
                .build();
    }
}
