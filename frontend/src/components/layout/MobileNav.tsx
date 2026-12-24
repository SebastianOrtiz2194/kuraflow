'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cat } from '@/components/brand/Cat';
import { Icon } from '@/components/brand/Icon';
import { useUser } from '@/context/UserContext';
import { isCurrent, phoneBar } from './navigation';
import { newNotifications } from './Notifications';
import './MobileNav.css';

/** Icons only. The names stay for screen readers. */
export const MobileNav: React.FC = () => {
  const pathname = usePathname();
  const { dueCards, user } = useUser();
  const unread = user?.unreadNotifications ?? 0;

  return (
    <>
      <div className="phone-bar-fade" aria-hidden="true" />
      <nav className="phone-bar" aria-label="Main">
        {phoneBar.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="phone-bar-link"
            aria-current={isCurrent(pathname, item) ? 'page' : undefined}
          >
            {item.icon === 'cat' ? <Cat size={38} tone="text" /> : <Icon name={item.icon} size={32} />}
            <span className="sr-only">{item.label}</span>
            {item.href === '/flashcards' && !!dueCards?.length && (
              <span className="phone-bar-count">
                {dueCards.length > 99 ? '99+' : dueCards.length}
                <span className="sr-only"> cards to review</span>
              </span>
            )}
            {item.href === '/profile' && unread > 0 && (
              <span className="phone-bar-count">
                {newNotifications(unread)}
                <span className="sr-only"> new notifications</span>
              </span>
            )}
          </Link>
        ))}
      </nav>
    </>
  );
};
