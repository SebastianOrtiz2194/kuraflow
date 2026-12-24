package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.ActivityHeatmapDto;
import com.kuraflow.gamification.dto.ActivityItemDto;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.XpEntryRepository;
import com.kuraflow.gamification.repository.XpEntryRepository.StudyDay;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** What somebody did, from the XP ledger. */
@Service
@RequiredArgsConstructor
public class ActivityHistoryService {

    private final XpEntryRepository xpEntryRepository;
    private final PeopleService peopleService;

    @Transactional(readOnly = true)
    public List<ActivityItemDto> getRecentActivities(UUID userId) {
        return xpEntryRepository.findTop20ByUserIdAndReasonInOrderByCreatedAtDescIdDesc(userId, XpReason.HISTORY).stream()
                .map(entry -> new ActivityItemDto(entry.getReason().getActivityType(), entry.getReason().getDescription(),
                        entry.getAmount(), entry.getCreatedAt()))
                .toList();
    }

    /** One entry for each of the last days where the learner is, today included. */
    @Transactional(readOnly = true)
    public List<ActivityHeatmapDto> getHeatmap(UUID userId, int days) {
        ZoneId zone = peopleService.zoneOf(userId);
        LocalDate today = LocalDate.now(zone);
        LocalDate first = today.minusDays(Math.clamp(days, 7, 365) - 1L);
        Map<LocalDate, StudyDay> studied = xpEntryRepository
                .studyDays(userId, zone.getId(), first.atStartOfDay(zone).toInstant(), XpReason.STUDY.stream().map(XpReason::name).toList()).stream()
                .collect(Collectors.toMap(StudyDay::getDay, Function.identity()));

        return first.datesUntil(today.plusDays(1)).map(date -> {
            StudyDay day = studied.get(date);
            return day == null
                    ? new ActivityHeatmapDto(date, 0, 0, 0)
                    : new ActivityHeatmapDto(date, day.getThings(), day.getXp(), levelOf(day.getThings(), day.getXp()));
        }).toList();
    }

    private static int levelOf(int things, int xp) {
        if (xp >= 100 || things >= 5) return 4;
        if (xp >= 50 || things >= 3) return 3;
        if (xp >= 20 || things >= 2) return 2;
        return 1;
    }
}
