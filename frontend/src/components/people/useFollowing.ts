import { useState } from 'react';
import { useUser } from '@/context/UserContext';
import { useToast } from '@/components/ui/Toast';
import { followUser, getFollowingIds, unfollowUser } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';

/** Who you follow. The buttons change at once, and change back if the server says no. */
export function useFollowing(onChange?: () => void) {
  const { user, refreshUser } = useUser();
  const { showToast } = useToast();
  const { data } = useLoad(user && `following ${user.id}`, () => getFollowingIds(user!.id));
  const [changes, setChanges] = useState<Record<string, boolean>>({});

  const isFollowing = (id: string) => changes[id] ?? data?.includes(id) ?? false;

  const toggle = async (id: string, name: string) => {
    const next = !isFollowing(id);
    setChanges(before => ({ ...before, [id]: next }));
    try {
      await (next ? followUser(id) : unfollowUser(id));
      onChange?.();
      refreshUser();
    } catch {
      setChanges(before => ({ ...before, [id]: !next }));
      showToast({ type: 'info', title: `${name} was not ${next ? 'followed' : 'unfollowed'}`, description: 'Check your connection and try again.' });
    }
  };

  return { isReady: data !== null, isFollowing, toggle };
}

export type Following = ReturnType<typeof useFollowing>;
