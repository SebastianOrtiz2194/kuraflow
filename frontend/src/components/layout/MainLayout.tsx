import React from 'react';
import { MobileNav } from './MobileNav';
import { SearchProvider } from './Search';
import { Sidebar } from './Sidebar';
import './MainLayout.css';

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <SearchProvider>
    <a href="#content" className="skip-link">Skip to the content</a>
    <div className="layout">
      <Sidebar />
      <main id="content" tabIndex={-1} className="layout-content">
        {children}
      </main>
      <MobileNav />
    </div>
  </SearchProvider>
);
