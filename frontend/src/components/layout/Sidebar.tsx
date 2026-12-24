'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useUser } from '@/context/UserContext';
import { useToast } from '@/components/ui/Toast';
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Trophy,
  User,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import './Sidebar.css';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Lessons', href: '/lessons', icon: BookOpen },
  { label: 'Flashcards', href: '/flashcards', icon: Layers },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, displayName, avatarInitials, logout } = useUser();
  const { showToast } = useToast();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        footerRef.current &&
        !footerRef.current.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setIsUserMenuOpen(false);
    const signedOut = await logout();
    showToast(signedOut
      ? { title: 'Signed Out', description: 'You have been signed out successfully.', type: 'info' }
      : { title: "Couldn't sign out", description: 'Check your connection and try again.', type: 'info' });
  };

  return (
    <aside className={`sidebar ${isCollapsed ? 'is-collapsed' : ''}`}>
      <div className="sidebar-header">
        <Link href="/dashboard" className="logo" style={{ textDecoration: 'none' }}>
          <span className="logo-icon">🌊</span>
          {!isCollapsed && <span className="logo-text">KuraFlow</span>}
        </Link>
        <button
          className="collapse-toggle"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${isActive ? 'is-active' : ''}`}
              title={isCollapsed ? item.label : undefined}
            >
              <span className="nav-icon">
                <Icon size={18} />
              </span>
              {!isCollapsed && <span className="nav-label">{item.label}</span>}
              {isActive && !isCollapsed && <span className="active-indicator" />}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer" ref={footerRef}>
        <button
          type="button"
          className={`user-brief-btn ${isUserMenuOpen ? 'active' : ''}`}
          onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
          aria-expanded={isUserMenuOpen}
        >
          <span className="user-avatar" aria-hidden="true">{avatarInitials}</span>

          {!isCollapsed && (
            <span className="user-info">
              <span className="user-name">{displayName}</span>
            </span>
          )}
          <span className="sr-only">{isCollapsed ? `${displayName}, account menu` : ', account menu'}</span>

          {!isCollapsed && (
            <span className="user-menu-chevron">
              {isUserMenuOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          )}
        </button>
      </div>

      {isUserMenuOpen && (
        <div className="user-menu-popover shadow-lg" ref={menuRef}>
          <div className="user-menu-header">
            <div className="user-menu-avatar-large">
              {avatarInitials}
            </div>
            <div className="user-menu-details">
              <h4 className="user-menu-name">{displayName}</h4>
              <span className="user-menu-email">{user?.email}</span>
            </div>
          </div>

          <div className="user-menu-divider" />

          <div className="user-menu-actions">
            <button
              className="user-menu-item"
              onClick={() => {
                setIsUserMenuOpen(false);
                router.push('/profile');
              }}
            >
              <span className="menu-item-icon">
                <User size={16} />
              </span>
              <div className="menu-item-text">
                <span className="menu-item-title">My Profile</span>
                <span className="menu-item-desc">XP, badges & streak history</span>
              </div>
            </button>

            <button
              className="user-menu-item"
              onClick={() => {
                setIsUserMenuOpen(false);
                router.push('/settings');
              }}
            >
              <span className="menu-item-icon">
                <Settings size={16} />
              </span>
              <div className="menu-item-text">
                <span className="menu-item-title">Settings</span>
                <span className="menu-item-desc">Preferences & daily goals</span>
              </div>
            </button>
          </div>

          <div className="user-menu-divider" />

          <div className="user-menu-footer">
            <button className="user-menu-logout-btn" onClick={handleSignOut}>
              <LogOut size={16} className="logout-icon" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
