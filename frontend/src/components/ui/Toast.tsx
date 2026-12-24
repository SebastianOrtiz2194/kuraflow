"use client";

import React, { useState, createContext, useContext, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { BadgeSeal } from '@/components/badges/BadgeSeal';
import { Cat } from '@/components/brand/Cat';
import { getUserProfile } from '@/lib/api';
import { isSignedIn } from '@/lib/session';
import './Toast.css';

interface ToastMessage {
  id: string;
  title: string;
  description: string;
  badge?: { code: string; category: string };
  xpReward?: number;
  type: 'badge-earned' | 'info' | 'success';
}

interface ToastContextType {
  showToast: (message: Omit<ToastMessage, 'id'>) => void;
  checkNewBadges: () => Promise<void>;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const pathname = usePathname();

  const showToast = useCallback((message: Omit<ToastMessage, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { ...message, id }]);
    
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const checkNewBadges = useCallback(async () => {
    try {
      if (!isSignedIn()) return;
      const profile = await getUserProfile();
      const badges = profile.badges || [];
      const seenBadgesKey = `kuraflow_seen_badges_${profile.userId || 'default'}`;
      const localSeen = localStorage.getItem(seenBadgesKey);
      
      if (!localSeen) {
        const initialIds = badges.map((b) => b.badgeId);
        localStorage.setItem(seenBadgesKey, JSON.stringify(initialIds));
        return;
      }
      
      const seenIds: string[] = JSON.parse(localSeen);
      const newBadges = badges.filter((b) => !seenIds.includes(b.badgeId));
      
      if (newBadges.length > 0) {
        newBadges.forEach((badge) => {
          showToast({
            title: `New badge: ${badge.name}`,
            description: badge.description,
            badge,
            xpReward: badge.xpReward,
            type: 'badge-earned',
          });
        });
        
        const updatedIds = [...seenIds, ...newBadges.map((b) => b.badgeId)];
        localStorage.setItem(seenBadgesKey, JSON.stringify(updatedIds));
      }
    } catch (error) {
      console.error('Error checking for new badges:', error);
    }
  }, [showToast]);

  useEffect(() => {
    checkNewBadges();

    const interval = setInterval(checkNewBadges, 15000);

    const handleFocus = () => {
      checkNewBadges();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [pathname, checkNewBadges]);

  return (
    <ToastContext.Provider value={{ showToast, checkNewBadges }}>
      {children}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.badge ? <BadgeSeal {...toast.badge} size={56} /> : <Cat mood={toast.type === 'success' ? 'happy' : 'oops'} size={52} />}
            <div className="toast-content">
              <div className="toast-title">{toast.title}</div>
              <div className="toast-description">{toast.description}</div>
              {!!toast.xpReward && (
                <div className="toast-xp">{toast.xpReward} XP</div>
              )}
            </div>
            <button
              type="button"
              className="toast-close"
              aria-label="Close"
              onClick={() => removeToast(toast.id)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
