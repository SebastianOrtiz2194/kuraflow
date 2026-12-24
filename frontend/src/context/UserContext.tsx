'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { saveTimezone } from '@/lib/api';
import { forgetStoredTokens, isSignedIn, onSignedOutElsewhere, signOut } from '@/lib/session';
import { settingsVersion, syncSettings } from '@/lib/accountSettings';
import { savePreference } from '@/lib/preferences';
import { stopNotificationsOfOthers, unsubscribeFromPushNotifications } from '@/lib/push';
import { fetchAccount, fetchDueCards, fetchProfile, queryClient } from '@/lib/queries';
import type { SrsDueCard, UserInfo, UserProfile } from '@/lib/types';

interface UserContextType {
  user: UserInfo | null;
  profile: UserProfile | null;
  isLoading: boolean;
  currentStreak: number;
  /** Cards to review now, or null while we don't know. */
  dueCards: SrsDueCard[] | null;
  displayName: string;
  refreshUser: () => Promise<void>;
  logout: () => Promise<boolean>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dueCards, setDueCards] = useState<SrsDueCard[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loading = useRef<Promise<void> | null>(null);

  const loadUserData = useCallback(async () => {
    if (!isSignedIn()) {
      setUser(null);
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      const version = settingsVersion();
      const [infoData, profileData, dueData] = await Promise.all([
        fetchAccount().catch(() => null),
        fetchProfile().catch(() => null),
        fetchDueCards().catch(() => null),
      ]);

      if (infoData) {
        syncSettings(infoData.id, infoData.settings, version).catch(error => console.error('Failed to save the settings:', error));
        setUser(infoData);
        const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
        if (timeZone && timeZone !== infoData.timezone) {
          saveTimezone(timeZone).catch(error => console.error('Failed to save the time zone:', error));
        }
        stopNotificationsOfOthers(infoData.id).catch(error => console.error('Failed to stop notifications:', error));
      }
      if (profileData) setProfile(profileData);
      if (dueData) setDueCards(dueData);
    } catch (error) {
      console.error('Error loading user session:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /** Pages ask for fresh data when they open. Requests at the same time share one answer. */
  const fetchUserData = useCallback(() => {
    loading.current ??= loadUserData().finally(() => {
      loading.current = null;
    });
    return loading.current;
  }, [loadUserData]);

  const leave = useCallback(() => {
    savePreference('notifications', null);
    setUser(null);
    setProfile(null);
    setDueCards(null);
    // The next person here must not see any of this.
    queryClient.clear();
    router.push('/login');
  }, [router]);

  useEffect(() => onSignedOutElsewhere(leave), [leave]);

  useEffect(() => {
    forgetStoredTokens();
    fetchUserData();
  }, [fetchUserData]);

  const displayName = user?.displayName || profile?.displayName || 'Learner';

  const logout = async () => {
    await unsubscribeFromPushNotifications().catch(err => console.error('Failed to stop notifications:', err));
    const signedOut = await signOut();
    if (signedOut) leave();
    return signedOut;
  };

  const currentStreak = profile?.currentStreak ?? 0;

  return (
    <UserContext.Provider
      value={{
        user,
        profile,
        isLoading,
        currentStreak,
        dueCards,
        displayName,
        refreshUser: fetchUserData,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export function useUser(): UserContextType {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
