'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cat } from '@/components/brand/Cat';
import { Icon } from '@/components/brand/Icon';
import { useUser } from '@/context/UserContext';
import { isCurrent, phoneBar } from './navigation';
import './MobileNav.css';

/** Icons only. The names stay for screen readers. */
export const MobileNav: React.FC = () => {
  const pathname = usePathname();
  const { dueCards } = useUser();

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
          </Link>
        ))}
      </nav>
    </>
  );
};
