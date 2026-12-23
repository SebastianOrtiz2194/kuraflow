'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { requestPasswordReset } from '@/lib/passwordReset';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    const result = await requestPasswordReset(email);
    setIsLoading(false);

    if (result === 'ok') {
      setIsSubmitted(true);
    } else if (result === 'too-many') {
      setError('Too many attempts. Please wait a minute and try again.');
    } else {
      setError("We couldn't send the email. Please try again.");
    }
  };

  if (isSubmitted) {
    return (
      <AuthLayout
        title="Check Your Email"
        subtitle={`If ${email} has an account, a link to choose a new password is on its way. It works for 30 minutes.`}
      >
        <p className="auth-form-subtitle" style={{ textAlign: 'center' }}>Nothing after a few minutes? Look in your spam folder, or ask for a new link.</p>
        <Button variant="primary" style={{ width: '100%', marginTop: '1rem' }} onClick={() => setIsSubmitted(false)}>
          Ask for a New Link
        </Button>
        <div className="auth-form-footer">
          <Link href="/login" className="auth-link">Return to login</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Enter your email address and we'll send you a link to choose a new password."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <Input
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {error && <div role="alert" style={{ color: 'var(--color-seal-text)', fontSize: 'var(--text-base)', textAlign: 'center' }}>{error}</div>}

        <Button type="submit" variant="primary" size="lg" disabled={isLoading} style={{ marginTop: '0.5rem' }}>
          {isLoading ? 'Sending...' : 'Send Reset Link'}
        </Button>
      </form>

      <div className="auth-form-footer">
        Remember your password? <Link href="/login" className="auth-link">Sign in</Link>
      </div>
    </AuthLayout>
  );
}
