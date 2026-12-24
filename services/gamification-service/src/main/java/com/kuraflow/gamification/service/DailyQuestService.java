package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.ClaimQuestResponse;
import com.kuraflow.gamification.dto.DailyQuestDto;
import com.kuraflow.gamification.entity.DailyQuest;
import com.kuraflow.gamification.entity.QuestType;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.DailyQuestRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class DailyQuestService {

    private final DailyQuestRepository dailyQuestRepository;
    private final StreakService streakService;

    @Transactional
    public List<DailyQuestDto> getDailyQuests(UUID userId) {
        return questsOfToday(userId).stream()
                .sorted(Comparator.comparing(DailyQuest::getQuestType))
                .map(DailyQuestService::toDto)
                .toList();
    }

    @Transactional
    public void recordProgress(UUID userId, QuestType type, int amount) {
        questsOfToday(userId);
        dailyQuestRepository.addProgress(userId, today(), type, amount);
    }

    @Transactional
    public ClaimQuestResponse claimQuest(UUID userId, UUID questId) {
        DailyQuest quest = dailyQuestRepository.findByUserIdAndId(userId, questId)
                .orElseThrow(() -> new IllegalArgumentException("Daily quest not found: " + questId));

        if (dailyQuestRepository.claim(userId, questId) == 0) {
            throw new IllegalStateException("This quest is not finished, or its XP was already claimed");
        }

        int totalXp = streakService.addBonusXp(userId, quest.getXpReward(), XpReason.QUEST, questId.toString());
        log.info("User {} claimed {} XP for quest {}", userId, quest.getXpReward(), quest.getQuestType());
        return new ClaimQuestResponse(questId, quest.getXpReward(), totalXp);
    }

    private List<DailyQuest> questsOfToday(UUID userId) {
        List<DailyQuest> quests = dailyQuestRepository.findByUserIdAndQuestDate(userId, today());
        if (quests.size() == QuestType.values().length) {
            return quests;
        }
        for (QuestType type : QuestType.values()) {
            dailyQuestRepository.createIfMissing(userId, today(), type.name(), type.getTitle(), type.getTarget(), type.getXpReward());
        }
        return dailyQuestRepository.findByUserIdAndQuestDate(userId, today());
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }

    private static DailyQuestDto toDto(DailyQuest quest) {
        return new DailyQuestDto(quest.getId(), quest.getTitle(), quest.getTargetCount(),
                Math.min(quest.getCurrentCount(), quest.getTargetCount()), quest.getXpReward(),
                quest.getIsCompleted(), quest.getIsClaimed());
    }
}
