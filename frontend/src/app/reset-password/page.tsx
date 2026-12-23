'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { resetPassword, resetTokenFromHash } from '@/lib/passwordReset';

function watchHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function signOutHere() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  document.cookie = 'accessToken=; path=/; max-age=0; SameSite=Lax';
}

export default function ResetPasswordPage() {
  const hash = useSyncExternalStore(watchHash, () => window.location.hash, () => null);
  const token = hash === null ? null : resetTokenFromHash(hash);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [rejectedToken, setRejectedToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setIsLoading(true);
    const result = await resetPassword(token, password);
    setIsLoading(false);

    if (result === 'ok') {
      signOutHere();
      setIsDone(true);
      window.history.replaceState(null, '', window.location.pathname);
    } else if (result === 'invalid-link') {
      setRejectedToken(token);
    } else if (result === 'too-many') {
      setError('Too many attempts. Please wait a minute and try again.');
    } else {
      setError("We couldn't save your new password. Please try again.");
    }
  };

  if (isDone) {
    return (
      <AuthLayout title="Password Changed" subtitle="Sign in with your new password. Your other devices will be signed out within an hour.">
        <div className="auth-form-footer">
          <Link href="/login" className="auth-link">Go to login</Link>
        </div>
      </AuthLayout>
    );
  }

  if (hash !== null && (!token || token === rejectedToken)) {
    return (
      <AuthLayout title="This Link Doesn't Work" subtitle="It was already used, or it is more than 30 minutes old.">
        <div className="auth-form-footer">
          <Link href="/forgot-password" className="auth-link">Ask for a new link</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a New Password" subtitle="Use at least 8 characters.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <Input
          label="New Password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <div role="alert" style={{ color: 'var(--danger-color)', fontSize: '0.875rem', textAlign: 'center' }}>{error}</div>}

        <Button type="submit" variant="primary" size="lg" disabled={isLoading || !token} style={{ marginTop: '0.5rem' }}>
          {isLoading ? 'Saving...' : 'Save New Password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
