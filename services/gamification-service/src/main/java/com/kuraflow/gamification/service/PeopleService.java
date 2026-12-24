package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.Profile;
import com.kuraflow.gamification.repository.ProfileRepository;
import com.kuraflow.shared.events.ProfileChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Names, and where the day of each person starts. */
@Service
@RequiredArgsConstructor
public class PeopleService {

    private final ProfileRepository profileRepository;

    @Transactional
    public void store(ProfileChangedEvent event) {
        profileRepository.store(event.getUserId(), event.getDisplayName(), event.getAvatarUrl(), event.getTimezone(), event.getChangedAt());
    }

    @Transactional(readOnly = true)
    public Map<UUID, Profile> find(Collection<UUID> userIds) {
        return profileRepository.findAllById(userIds).stream().collect(Collectors.toMap(Profile::getUserId, Function.identity()));
    }

    @Transactional(readOnly = true)
    public ZoneId zoneOf(UUID userId) {
        return profileRepository.findById(userId).map(profile -> ZoneId.of(profile.getTimezone())).orElse(ZoneOffset.UTC);
    }

    public LocalDate today(UUID userId) {
        return LocalDate.now(zoneOf(userId));
    }
}
