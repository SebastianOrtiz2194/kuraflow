'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthError, AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useUser } from '@/context/UserContext';
import { signUp } from '@/lib/session';

const ERRORS = {
  rejected: 'Check your details: the password needs at least 8 characters, and each email can have one account.',
  'too-many': 'Too many attempts. Please wait a minute and try again.',
  error: 'We couldn’t create your account. Please try again.',
};

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useUser();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    const result = await signUp(name, email, password);
    if (result === 'ok') {
      refreshUser();
      router.push('/dashboard');
      return;
    }
    setIsLoading(false);
    setError(ERRORS[result]);
  };

  return (
    <AuthLayout title="Create your account" footer={<>Already have one? <Link href="/login">Sign in</Link></>}>
      <form onSubmit={handleSubmit}>
        <Input label="Name" hint="Other people see it on the leaderboard." autoComplete="nickname" maxLength={100} value={name} onChange={event => setName(event.target.value)} required />
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
        <Input
          label="Password"
          hint="At least 8 characters."
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
        />
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" size="lg" isLoading={isLoading}>Create account</Button>
      </form>
    </AuthLayout>
  );
}
