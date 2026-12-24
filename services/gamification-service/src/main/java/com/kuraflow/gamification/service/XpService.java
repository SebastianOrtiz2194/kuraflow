package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.XpEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

/** The only place that changes XP. */
@Service
@RequiredArgsConstructor
public class XpService {

    /** The leaderboards follow when the change is really saved. */
    public record XpChanged(UUID userId) {}

    private final XpEntryRepository xpEntryRepository;
    private final ApplicationEventPublisher events;

    /** The learner's row has to be locked. Returns false, and changes nothing, when the same source already counted. */
    @Transactional(propagation = Propagation.MANDATORY)
    public boolean add(UserStreak streak, int amount, XpReason reason, String source, Instant at) {
        if (xpEntryRepository.addOnce(streak.getUserId(), amount, reason.name(), source, at) == 0) {
            return false;
        }
        streak.setTotalXp(streak.getTotalXp() + amount);
        events.publishEvent(new XpChanged(streak.getUserId()));
        return true;
    }
}
