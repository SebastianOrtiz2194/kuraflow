'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthError, AuthLayout } from '@/components/layout/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { requestPasswordReset } from '@/lib/passwordReset';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    const result = await requestPasswordReset(email);
    setIsLoading(false);

    if (result === 'ok') {
      setIsSubmitted(true);
    } else if (result === 'too-many') {
      setError('Too many attempts. Please wait a minute and try again.');
    } else {
      setError('We couldn’t send the email. Please try again.');
    }
  };

  const backToSignIn = <Link href="/login">Back to sign in</Link>;

  if (isSubmitted) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle={`If ${email} has an account, a link to choose a new password is on its way. It works for 30 minutes.`}
        footer={backToSignIn}
      >
        <p className="auth-footer">Nothing after a few minutes? Look in your spam folder, or ask for a new link.</p>
        <Button size="lg" onClick={() => setIsSubmitted(false)}>Ask for a new link</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="We’ll send you a link to choose a new one." footer={backToSignIn}>
      <form onSubmit={handleSubmit}>
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" size="lg" isLoading={isLoading}>Send the link</Button>
      </form>
    </AuthLayout>
  );
}
