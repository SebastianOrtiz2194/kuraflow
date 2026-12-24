import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { buyStreakFreeze } from '@/lib/api';
import { fetchProfile } from '@/lib/queries';
import type { UserProfile } from '@/lib/types';
import { Stamp } from './Stamp';

const xp = (amount: number) => `${amount.toLocaleString('en')} XP`;

/** The button, and the window that says what a freeze costs before you pay. */
export function BuyFreeze({ profile, onBought }: { profile: UserProfile; onBought: () => void }) {
  const { showToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const { totalXp, streakFreezes, streakFreezePrice: price } = profile;
  const canPay = totalXp >= price;

  const buy = async () => {
    setIsBuying(true);
    const bought = await buyStreakFreeze().then(
      () => true,
      // The answer may have been lost: look before anybody pays twice.
      () => fetchProfile().then(now => now.streakFreezes > streakFreezes, () => false),
    );
    setIsBuying(false);
    if (!bought) {
      showToast({ type: 'info', title: 'You didn’t get a freeze', description: 'Check your connection and try again.' });
      return;
    }
    setIsOpen(false);
    onBought();
    showToast({
      type: 'success',
      title: streakFreezes === 0 ? 'You have a freeze' : `You have ${streakFreezes + 1} freezes`,
      description: 'It saves your streak on the next day off.',
    });
  };

  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>Get a freeze</Button>
      {isOpen && (
        <Dialog
          title="Get a streak freeze?"
          onClose={() => setIsOpen(false)}
          footer={canPay ? (
            <>
              <Button variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button isLoading={isBuying} onClick={buy}>Pay {xp(price)}</Button>
            </>
          ) : <Button onClick={() => setIsOpen(false)}>Close</Button>}
        >
          <div className="freeze-offer">
            <Stamp kind="saved" art={null} size={84} rotate={-6} />
            <div>
              <p>A freeze saves your streak on one day without study. You don’t have to do anything that day.</p>
              {canPay ? (
                <p>
                  It costs <strong>{xp(price)}</strong> of your total, so you go from {xp(totalXp)} to {xp(totalXp - price)} and
                  can lose places on the all-time leaderboard. This week’s leaderboard stays the same.
                </p>
              ) : <p>It costs <strong>{xp(price)}</strong>, and you have {xp(totalXp)}. A few lessons more and it’s yours.</p>}
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
