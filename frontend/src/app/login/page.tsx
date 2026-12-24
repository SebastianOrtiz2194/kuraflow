'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthError, AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useUser } from '@/context/UserContext';
import { pageAfterSignIn, signIn } from '@/lib/session';

const ERRORS = {
  rejected: 'The email or the password is not right.',
  'too-many': 'Too many attempts. Please wait a minute and try again.',
  error: 'We couldn’t sign you in. Please try again.',
};

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    const result = await signIn(email, password);
    if (result === 'ok') {
      refreshUser();
      router.push(pageAfterSignIn(window.location.search, window.location.origin));
      return;
    }
    setIsLoading(false);
    setError(ERRORS[result]);
  };

  return (
    <AuthLayout title="Welcome back" footer={<>New here? <Link href="/register">Create an account</Link></>}>
      <form onSubmit={handleSubmit}>
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
        <Input
          label="Password"
          aside={<Link href="/forgot-password">Forgot your password?</Link>}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
        />
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" size="lg" isLoading={isLoading}>Sign in</Button>
      </form>
    </AuthLayout>
  );
}
