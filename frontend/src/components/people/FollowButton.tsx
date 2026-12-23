import React, { useState } from 'react';
import type { Following } from './useFollowing';
import './FollowButton.css';

export function FollowButton({ id, name, following }: { id: string; name: string; following: Following }) {
  const [isBusy, setIsBusy] = useState(false);
  const isOn = following.isFollowing(id);

  const toggle = async () => {
    if (isBusy) return;
    setIsBusy(true);
    await following.toggle(id, name);
    setIsBusy(false);
  };

  return (
    <button type="button" className="follow" aria-pressed={isOn} disabled={!following.isReady} onClick={toggle}>
      {isOn ? 'Following' : 'Follow'}
      <span className="sr-only"> {name}</span>
    </button>
  );
}
