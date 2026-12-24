import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useToast } from '@/components/ui/Toast';
import { claimQuest, getDailyQuests } from '@/lib/api';
import type { DailyQuest } from '@/lib/types';

/** Four small things to do today. The XP of a finished one waits for a click. */
export function DailyQuests({ quests: loaded, onClaimed }: { quests: DailyQuest[]; onClaimed: () => void }) {
  const { showToast } = useToast();
  const [claimed, setClaimed] = useState<ReadonlySet<string>>(new Set());
  /** What the server said after a claim failed, until the page loads again. */
  const [asked, setAsked] = useState<{ since: DailyQuest[]; quests: DailyQuest[] } | null>(null);
  const quests = (asked?.since === loaded ? asked.quests : loaded).map(quest => (claimed.has(quest.id) ? { ...quest, claimed: true } : quest));

  const claim = async ({ id }: DailyQuest) => {
    try {
      await claimQuest(id);
    } catch {
      // The answer may have been lost, so ask what the server knows.
      const known = await getDailyQuests().catch(() => null);
      if (known) setAsked({ since: loaded, quests: known });
      if (!known?.find(quest => quest.id === id)?.claimed) {
        showToast({ type: 'info', title: 'The XP is still waiting', description: 'Check your connection and try again.' });
        return;
      }
    }
    setClaimed(before => new Set(before).add(id));
    onClaimed();
  };

  return (
    <section className="dashboard-card">
      <h2>Daily quests</h2>
      {quests.length === 0 ? (
        <p className="dashboard-card-empty">The quests didn’t load. Open the page again to see them.</p>
      ) : (
        <ul className="goal-list quest-list">
          {quests.map(quest => (
            <li key={quest.id}>
              <div className="goal-row">
                <span>{quest.title}</span>
                {quest.completed && !quest.claimed ? (
                  <ClaimButton quest={quest} onClaim={() => claim(quest)} />
                ) : (
                  <span className="goal-count">
                    {quest.claimed ? 'Claimed' : `${quest.currentCount} of ${quest.targetCount}`}
                    <span className="quest-reward">+{quest.xpReward} XP</span>
                  </span>
                )}
              </div>
              <ProgressBar value={quest.currentCount} max={quest.targetCount} variant={quest.completed ? 'secondary' : 'primary'} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ClaimButton({ quest, onClaim }: { quest: DailyQuest; onClaim: () => Promise<void> }) {
  const [isClaiming, setIsClaiming] = useState(false);
  const claim = async () => {
    setIsClaiming(true);
    await onClaim();
    setIsClaiming(false);
  };
  return <Button size="sm" className="quest-claim" isLoading={isClaiming} onClick={claim}>Claim {quest.xpReward} XP</Button>;
}
