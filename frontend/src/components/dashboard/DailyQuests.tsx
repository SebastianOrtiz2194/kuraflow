import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useToast } from '@/components/ui/Toast';
import { claimQuest, getDailyQuests } from '@/lib/api';
import type { DailyQuest } from '@/lib/types';

/** Four small things to do today. The XP of a finished one waits for a click. */
export function DailyQuests({ quests: loaded, onClaimed }: { quests: DailyQuest[]; onClaimed: () => void }) {
  const { showToast } = useToast();
  /** What changed here after the page loaded. */
  const [changed, setChanged] = useState<{ since: DailyQuest[]; quests: DailyQuest[] } | null>(null);
  const quests = changed?.since === loaded ? changed.quests : loaded;
  const setQuests = (next: DailyQuest[]) => setChanged({ since: loaded, quests: next });
  const [claiming, setClaiming] = useState<string | null>(null);

  const claim = async ({ id }: DailyQuest) => {
    setClaiming(id);
    try {
      await claimQuest(id);
      setQuests(quests.map(quest => (quest.id === id ? { ...quest, claimed: true } : quest)));
      onClaimed();
    } catch {
      // The answer may have been lost, so ask what the server knows.
      const known = await getDailyQuests().catch(() => null);
      if (known) setQuests(known);
      if (known?.find(quest => quest.id === id)?.claimed) onClaimed();
      else showToast({ type: 'info', title: 'The XP is still waiting', description: 'Check your connection and try again.' });
    } finally {
      setClaiming(null);
    }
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
                  <Button size="sm" className="quest-claim" isLoading={claiming === quest.id} onClick={() => claim(quest)}>
                    Claim {quest.xpReward} XP
                  </Button>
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
