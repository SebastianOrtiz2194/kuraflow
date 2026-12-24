import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { Scene } from '@/components/route/Scene';
import { COURSES } from '@/lib/courses';
import { useChosenCourse } from '@/lib/useChosenCourse';
import './AuthLayout.css';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Another way to go on, under the form. */
  footer?: React.ReactNode;
}

/** A form on the platform, with the train or the ferry waiting below. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const course = useChosenCourse() ?? COURSES.ja;
  return (
    <div className="auth">
      <header>
        <Link href="/" className="auth-logo"><Logo width={168} /></Link>
      </header>
      <main>
        <h1>{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        {children}
        {footer && <p className="auth-footer">{footer}</p>}
      </main>
      <footer><Scene course={course} /></footer>
    </div>
  );
}

export function AuthError({ children }: { children: string }) {
  return <p role="alert" className="auth-error">{children}</p>;
}
