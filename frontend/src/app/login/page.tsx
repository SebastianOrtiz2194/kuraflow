'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { pageAfterSignIn, signIn } from '@/lib/session';

const ERRORS = {
  rejected: 'The email or the password is not right.',
  'too-many': 'Too many attempts. Please wait a minute and try again.',
  error: "We couldn't sign you in. Please try again.",
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    
    const result = await signIn(email, password);
    if (result === 'ok') {
      router.push(pageAfterSignIn(window.location.search, window.location.origin));
      return;
    }

    setIsLoading(false);
    setError(ERRORS[result]);
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Enter your credentials to access your account."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error && !email ? 'Email is required' : ''}
          required
        />
        
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <label className="input-label">Password</label>
            <Link href="/forgot-password" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-action)', textDecoration: 'none', fontWeight: 500 }}>
              Forgot password?
            </Link>
          </div>
          <Input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error && !password ? 'Password is required' : ''}
            required
          />
        </div>

        {error && <div role="alert" style={{ color: 'var(--color-seal-text)', fontSize: 'var(--text-base)', textAlign: 'center' }}>{error}</div>}

        <Button type="submit" variant="primary" size="lg" disabled={isLoading} style={{ marginTop: '0.5rem' }}>
          {isLoading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <div className="auth-form-footer">
        Don&apos;t have an account? <Link href="/register" className="auth-link">Sign up</Link>
      </div>
    </AuthLayout>
  );
}
