'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cat } from '@/components/brand/Cat';
import { Icon } from '@/components/brand/Icon';
import { Logo } from '@/components/brand/Logo';
import { NotificationsButton } from './Notifications';
import { SearchButton } from './Search';
import { isCurrent, sideMenu } from './navigation';
import './Sidebar.css';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="sidebar-logo">
        <Logo />
      </Link>

      <nav aria-label="Main" className="sidebar-nav">
        {sideMenu.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="sidebar-link"
            title={item.label}
            aria-current={isCurrent(pathname, item) ? 'page' : undefined}
          >
            <span className="sidebar-icon">
              {item.icon === 'cat' ? <Cat size={29} tone="text" /> : <Icon name={item.icon} />}
            </span>
            <span className="sidebar-label">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-foot">
        <NotificationsButton className="sidebar-link">
          <span className="sidebar-label">Notifications</span>
        </NotificationsButton>
        <SearchButton className="sidebar-link sidebar-search">
          <span className="sidebar-label sidebar-search-label">
            Search <kbd>Ctrl K</kbd>
          </span>
        </SearchButton>
      </div>
    </aside>
  );
};
