'use client';

import React, { useEffect, useState } from 'react';
import { BadgeSeal } from '@/components/badges/BadgeSeal';
import { Cat } from '@/components/brand/Cat';
import { Icon } from '@/components/brand/Icon';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useUser } from '@/context/UserContext';
import { getNotifications, markNotificationsRead } from '@/lib/api';
import { dayName } from '@/lib/history';
import type { AppNotification } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import './Notifications.css';

export const newNotifications = (count: number) => (count > 99 ? '99+' : String(count));

export function NotificationsButton({ className, children }: { className: string; children: React.ReactNode }) {
  const { user } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const count = user?.unreadNotifications ?? 0;
  return (
    <>
      <button type="button" className={className} title="Notifications" onClick={() => setIsOpen(true)}>
        <span className="sidebar-icon notifications-icon">
          <Icon name="notifications" />
          {count > 0 && <span aria-hidden="true" className="notifications-count">{newNotifications(count)}</span>}
        </span>
        {children}
        {count > 0 && <span className="sr-only"> ({count} new)</span>}
      </button>
      {isOpen && <NotificationsDialog onClose={() => setIsOpen(false)} />}
    </>
  );
}

function NotificationsDialog({ onClose }: { onClose: () => void }) {
  const { refreshUser } = useUser();
  const { data: items, failed, retry } = useLoad('notifications', getNotifications, { once: true });
  const hasNew = items?.some(item => item.isNew) ?? false;

  useEffect(() => {
    if (hasNew) markNotificationsRead().then(refreshUser).catch(error => console.error('The notifications are still new:', error));
  }, [hasNew, refreshUser]);

  return (
    <Dialog title="Notifications" onClose={onClose}>
      {failed && (
        <div className="notifications-message">
          <Cat mood="oops" size={72} />
          <div><p>They didn’t load. Check your connection.</p><Button size="sm" onClick={retry}>Try again</Button></div>
        </div>
      )}
      {!failed && !items && <p role="status">Looking for news...</p>}
      {items?.length === 0 && (
        <div className="notifications-message">
          <Cat mood="asleep" size={72} />
          <p>Nothing yet. New badges and new followers will be here.</p>
        </div>
      )}
      {!!items?.length && (
        // The list can scroll, so the keyboard has to reach it.
        <ul tabIndex={0} aria-label="Latest notifications" className="notifications-list">
          {items.map(item => <Item key={item.id} item={item} />)}
        </ul>
      )}
    </Dialog>
  );
}

function Item({ item }: { item: AppNotification }) {
  const { profile } = useUser();
  const badge = profile?.badges.find(({ code }) => code === item.subject);
  return (
    <li>
      <span className="notifications-picture">
        {item.type === 'BADGE' ? <BadgeSeal code={item.subject} category={badge?.category ?? 'completion'} size={46} /> : <Icon name="profile" size={28} />}
      </span>
      <div>
        <strong>{item.title}</strong>
        <p>{item.body}</p>
        <p className="notifications-day">
          {item.isNew && <span>New</span>}
          {dayName(new Date(item.createdAt), new Date())}
        </p>
      </div>
    </li>
  );
}
