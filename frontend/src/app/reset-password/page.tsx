'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AuthError, AuthLayout } from '@/components/layout/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { resetPassword, resetTokenFromHash } from '@/lib/passwordReset';

function watchHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export default function ResetPasswordPage() {
  const hash = useSyncExternalStore(watchHash, () => window.location.hash, () => null);
  const token = hash === null ? null : resetTokenFromHash(hash);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [rejectedToken, setRejectedToken] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setError('');
    setIsLoading(true);
    const result = await resetPassword(token, password);
    setIsLoading(false);

    if (result === 'ok') {
      setIsDone(true);
      window.history.replaceState(null, '', window.location.pathname);
    } else if (result === 'invalid-link') {
      setRejectedToken(token);
    } else if (result === 'too-many') {
      setError('Too many attempts. Please wait a minute and try again.');
    } else {
      setError('We couldn’t save your new password. Please try again.');
    }
  };

  if (isDone) {
    return (
      <AuthLayout
        title="Your password is changed"
        subtitle="Sign in with the new one. Your other devices will be signed out within 15 minutes."
      >
        <Link href="/login" className="btn btn-primary btn-lg">Sign in</Link>
      </AuthLayout>
    );
  }

  if (hash !== null && (!token || token === rejectedToken)) {
    return (
      <AuthLayout title="This link doesn’t work" subtitle="It was already used, or it is more than 30 minutes old.">
        <Link href="/forgot-password" className="btn btn-primary btn-lg">Ask for a new link</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password">
      <form onSubmit={handleSubmit}>
        <Input
          label="New password"
          hint="At least 8 characters."
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
        />
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" size="lg" isLoading={isLoading} disabled={!token}>Save the new password</Button>
      </form>
    </AuthLayout>
  );
}
